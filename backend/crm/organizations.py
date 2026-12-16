"""Organizations (ORG): routes, request and reply models, and queries."""

import re
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Response
from pydantic import AfterValidator, BaseModel, ConfigDict
from sqlalchemy import Connection, and_, delete, func, insert, select, update

from backend import settings
from backend.api import Conn, OptionalText, RequiredText, not_found
from backend.crm.activities import TimelineEntry, organization_timeline
from backend.crm.contacts import Contact, list_contacts
from backend.crm.deal_rules import OPEN_STAGES
from backend.crm.deals import Deal, count_rows, list_deals
from backend.crm.tables import contacts, deals, organizations

router = APIRouter(prefix="/organizations", tags=["organizations"])

_HAS_SCHEME = re.compile(r"[a-z][a-z0-9+.-]*://", re.IGNORECASE)


def _add_https(value: str | None) -> str | None:
    """A website typed without https:// gets it (ORG-4)."""
    if value is not None and not _HAS_SCHEME.match(value):
        return f"https://{value}"
    return value


Website = Annotated[OptionalText, AfterValidator(_add_https)]


class OrganizationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: RequiredText
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationPatch(BaseModel):
    """The fields a form changed. Leaving a field out keeps it; optional fields can be cleared with null."""

    model_config = ConfigDict(extra="forbid")

    name: RequiredText = None  # type: ignore[assignment]
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value_cents: int
    created_at: datetime
    updated_at: datetime


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class OrganizationDeleteImpact(BaseModel):
    contact_count: int
    deal_count: int
    """Both stay, with no organization (DEL-2)."""


def _list_organizations(conn: Connection, organization_id: int | None = None) -> list[Organization]:
    """Organizations with their contact count, open deal count and open value (ORG-2)."""
    its_open_deals = and_(deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
    contact_count = (
        select(func.count())
        .select_from(contacts)
        .where(contacts.c.organization_id == organizations.c.id)
        .scalar_subquery()
    )
    open_deal_count = select(func.count()).select_from(deals).where(its_open_deals).scalar_subquery()
    open_value = select(func.coalesce(func.sum(deals.c.value_cents), 0)).where(its_open_deals).scalar_subquery()
    query = select(
        organizations,
        contact_count.label("contact_count"),
        open_deal_count.label("open_deal_count"),
        open_value.label("open_value_cents"),
    ).order_by(organizations.c.id)
    if organization_id is not None:
        query = query.where(organizations.c.id == organization_id)
    return [Organization(**row._mapping) for row in conn.execute(query)]


def _get_organization(conn: Connection, organization_id: int) -> Organization:
    found = _list_organizations(conn, organization_id)
    if not found:
        raise not_found("Organization")
    return found[0]


@router.get("")
def get_organizations(conn: Conn) -> list[Organization]:
    return _list_organizations(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationCreate, conn: Conn) -> Organization:
    moment = settings.now()
    values = body.model_dump() | {"created_at": moment, "updated_at": moment}
    organization_id = conn.execute(insert(organizations).values(values)).inserted_primary_key[0]
    return _get_organization(conn, organization_id)


@router.get("/{organization_id}")
def get_organization(organization_id: int, conn: Conn) -> OrganizationDetail:
    organization = _get_organization(conn, organization_id)
    return OrganizationDetail(
        **organization.model_dump(),
        contacts=list_contacts(conn, contacts.c.organization_id == organization_id),
        deals=list_deals(conn, deals.c.organization_id == organization_id),
    )


@router.patch("/{organization_id}")
def update_organization(organization_id: int, body: OrganizationPatch, conn: Conn) -> Organization:
    _get_organization(conn, organization_id)
    sent = body.model_dump(exclude_unset=True) | {"updated_at": settings.now()}
    conn.execute(update(organizations).where(organizations.c.id == organization_id).values(sent))
    return _get_organization(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, conn: Conn) -> Response:
    """Its contacts and deals stay, with no organization (DEL-2)."""
    _get_organization(conn, organization_id)
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))
    return Response(status_code=204)


@router.get("/{organization_id}/delete-impact")
def get_delete_impact(organization_id: int, conn: Conn) -> OrganizationDeleteImpact:
    """What deleting the organization does to linked records, for the dialog (DEL-1)."""
    _get_organization(conn, organization_id)
    return OrganizationDeleteImpact(
        contact_count=count_rows(conn, contacts, contacts.c.organization_id == organization_id),
        deal_count=count_rows(conn, deals, deals.c.organization_id == organization_id),
    )


@router.get("/{organization_id}/timeline")
def get_timeline(organization_id: int, conn: Conn) -> list[TimelineEntry]:
    _get_organization(conn, organization_id)
    return organization_timeline(conn, organization_id)
