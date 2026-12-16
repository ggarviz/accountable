"""Contacts (CON): routes, request and reply models, and queries."""

import re
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Response
from pydantic import AfterValidator, BaseModel, ConfigDict
from pydantic_core import PydanticCustomError
from sqlalchemy import ColumnElement, Connection, delete, insert, select, update

from backend import settings
from backend.api import Conn, OptionalText, RequiredText, check_exists, not_found
from backend.crm.activities import TimelineEntry, contact_timeline
from backend.crm.deals import Deal, count_rows, list_deals
from backend.crm.tables import activities, contacts, deals, full_name, organizations

router = APIRouter(prefix="/contacts", tags=["contacts"])

Status = Literal["lead", "qualified", "customer"]

_EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


def _check_email(value: str | None) -> str | None:
    if value is not None and not _EMAIL.fullmatch(value):
        raise PydanticCustomError("email", "Enter an email address, such as maria@example.com")
    return value


Email = Annotated[OptionalText, AfterValidator(_check_email)]
"""An email address, when one is given (CON-5)."""


class ContactCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: RequiredText
    last_name: OptionalText = None
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = "lead"


class ContactPatch(BaseModel):
    """The fields a form changed. Leaving a field out keeps it; optional fields can be cleared with null."""

    model_config = ConfigDict(extra="forbid")

    first_name: RequiredText = None  # type: ignore[assignment]
    last_name: OptionalText = None
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = None  # type: ignore[assignment]


class Contact(BaseModel):
    id: int
    first_name: str
    last_name: str | None
    name: str
    """The full name: first and last name, or the first name alone (CON-2)."""
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: Status
    created_at: datetime
    updated_at: datetime


class ContactOrganization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None


class ContactDetail(Contact):
    organization: ContactOrganization | None
    deals: list[Deal]
    """The deals they are the main contact for."""


class ContactDeleteImpact(BaseModel):
    deal_count: int
    """Deals they are the main contact for, which stay with no main contact."""
    activity_count: int
    """Activities logged on them, which are deleted."""


def list_contacts(conn: Connection, *filters: ColumnElement[bool]) -> list[Contact]:
    """Contacts with their full name and organization name. Other modules use it too."""
    query = (
        select(contacts, full_name().label("name"), organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id))
        .where(*filters)
        .order_by(contacts.c.id)
    )
    return [Contact(**row._mapping) for row in conn.execute(query)]


def _get_contact(conn: Connection, contact_id: int) -> Contact:
    found = list_contacts(conn, contacts.c.id == contact_id)
    if not found:
        raise not_found("Contact")
    return found[0]


@router.get("")
def get_contacts(conn: Conn) -> list[Contact]:
    return list_contacts(conn)


@router.post("", status_code=201)
def create_contact(body: ContactCreate, conn: Conn) -> Contact:
    check_exists(conn, organizations, body.organization_id, "organization_id", "Organization")
    moment = settings.now()
    values = body.model_dump() | {"created_at": moment, "updated_at": moment}
    contact_id = conn.execute(insert(contacts).values(values)).inserted_primary_key[0]
    return _get_contact(conn, contact_id)


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Conn) -> ContactDetail:
    contact = _get_contact(conn, contact_id)
    organization = conn.execute(
        select(organizations.c.id, organizations.c.name, organizations.c.website, organizations.c.industry).where(
            organizations.c.id == contact.organization_id
        )
    ).first()
    return ContactDetail(
        **contact.model_dump(),
        organization=ContactOrganization(**organization._mapping) if organization else None,
        deals=list_deals(conn, deals.c.main_contact_id == contact_id),
    )


@router.patch("/{contact_id}")
def update_contact(contact_id: int, body: ContactPatch, conn: Conn) -> Contact:
    _get_contact(conn, contact_id)
    sent = body.model_dump(exclude_unset=True)
    check_exists(conn, organizations, sent.get("organization_id"), "organization_id", "Organization")
    conn.execute(update(contacts).where(contacts.c.id == contact_id).values(sent | {"updated_at": settings.now()}))
    return _get_contact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn) -> Response:
    """Their deals stay with no main contact, and their activities are deleted (DEL-3)."""
    _get_contact(conn, contact_id)
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
    return Response(status_code=204)


@router.get("/{contact_id}/delete-impact")
def get_delete_impact(contact_id: int, conn: Conn) -> ContactDeleteImpact:
    """What deleting the contact does to linked records, for the dialog (DEL-1)."""
    _get_contact(conn, contact_id)
    return ContactDeleteImpact(
        deal_count=count_rows(conn, deals, deals.c.main_contact_id == contact_id),
        activity_count=count_rows(conn, activities, activities.c.contact_id == contact_id),
    )


@router.get("/{contact_id}/timeline")
def get_timeline(contact_id: int, conn: Conn) -> list[TimelineEntry]:
    _get_contact(conn, contact_id)
    return contact_timeline(conn, contact_id)
