"""Deals (DEAL): routes, request and reply models, and queries.

Every change to a deal goes through deal_rules.py.
"""

from datetime import date, datetime

from fastapi import APIRouter, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import ColumnElement, Connection, Row, func, select

from backend import settings
from backend.api import Conn, RequiredText, check_exists, not_found
from backend.crm import deal_rules
from backend.crm.activities import TimelineEntry, deal_timeline
from backend.crm.deal_rules import Stage
from backend.crm.tables import activities, contacts, deals, full_name, organizations, stage_changes

router = APIRouter(prefix="/deals", tags=["deals"])


class DealCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: RequiredText
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Stage = "new"
    value_cents: int = Field(ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    """Left out, the stage's usual probability (RULE-1)."""
    close_date: date


class DealPatch(BaseModel):
    """The fields a form changed. Leaving a field out keeps it; only the links can be cleared with null."""

    model_config = ConfigDict(extra="forbid")

    name: RequiredText = None  # type: ignore[assignment]
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Stage = None  # type: ignore[assignment]
    value_cents: int = Field(default=None, ge=0)  # type: ignore[assignment]
    probability: int = Field(default=None, ge=0, le=100)  # type: ignore[assignment]
    close_date: date = None  # type: ignore[assignment]


class MoveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stage: Stage
    index: int = Field(ge=0)
    """The place in the column, 0 at the top. A place past the end puts the deal last."""
    close_date: date | None = None
    """Used only when a Won or Lost deal reopens (RULE-4)."""


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    main_contact_id: int | None
    main_contact_name: str | None
    main_contact_is_customer: bool | None
    """Whether winning the deal would change the contact's status (RULE-5, DEAL-8)."""
    stage: Stage
    value_cents: int
    probability: int
    expected_cents: int
    close_date: date
    late: bool
    days_late: int
    position: int
    furthest_stage: Stage
    created_at: datetime
    updated_at: datetime


class PromotedContact(BaseModel):
    id: int
    name: str


class SavedDeal(Deal):
    """The reply to creating or editing a deal."""

    promoted_contact: PromotedContact | None
    """The main contact who became a customer with this save, if any (RULE-5)."""


class MoveReply(BaseModel):
    deal: Deal
    promoted_contact: PromotedContact | None
    """The main contact who became a customer with this move, if any (RULE-5)."""


class DealDeleteImpact(BaseModel):
    activity_count: int
    stage_change_count: int


def _deal_query():
    return select(
        deals,
        organizations.c.name.label("organization_name"),
        full_name().label("main_contact_name"),
        (contacts.c.status == "customer").label("main_contact_is_customer"),
    ).select_from(
        deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
            contacts, deals.c.main_contact_id == contacts.c.id
        )
    )


def _deal_reply(row: Row, today: date) -> Deal:
    late_days = deal_rules.days_late(row.stage, row.close_date, today)
    return Deal(
        **row._mapping,
        expected_cents=deal_rules.expected_cents(row.value_cents, row.probability),
        late=late_days > 0,
        days_late=late_days,
    )


def list_deals(conn: Connection, *filters: ColumnElement[bool]) -> list[Deal]:
    """Deals with their linked names, expected revenue and late flag. Other modules use it too."""
    today = settings.today()
    query = _deal_query().where(*filters).order_by(deals.c.id)
    return [_deal_reply(row, today) for row in conn.execute(query)]


def _get_deal(conn: Connection, deal_id: int) -> Deal:
    found = list_deals(conn, deals.c.id == deal_id)
    if not found:
        raise not_found("Deal")
    return found[0]


def _promoted_contact(conn: Connection, contact_id: int | None) -> PromotedContact | None:
    """The contact that deal_rules.py says became a customer, with their name for the message (FMT-4)."""
    if contact_id is None:
        return None
    name = conn.execute(select(full_name()).where(contacts.c.id == contact_id)).scalar_one()
    return PromotedContact(id=contact_id, name=name)


def _saved_deal(conn: Connection, deal_id: int, promoted_id: int | None) -> SavedDeal:
    return SavedDeal(**_get_deal(conn, deal_id).model_dump(), promoted_contact=_promoted_contact(conn, promoted_id))


def _check_links(conn: Connection, fields: dict) -> None:
    check_exists(conn, organizations, fields.get("organization_id"), "organization_id", "Organization")
    check_exists(conn, contacts, fields.get("main_contact_id"), "main_contact_id", "Contact")


def count_rows(conn: Connection, table, *filters: ColumnElement[bool]) -> int:
    """How many rows of `table` match the filters, for the delete dialogs. Other modules use it too."""
    return conn.execute(select(func.count()).select_from(table).where(*filters)).scalar_one()


@router.get("")
def get_deals(conn: Conn) -> list[Deal]:
    return list_deals(conn)


@router.post("", status_code=201)
def create_deal(body: DealCreate, conn: Conn) -> SavedDeal:
    fields = body.model_dump()
    _check_links(conn, fields)
    deal_id, promoted_id = deal_rules.create_deal(conn, fields)
    return _saved_deal(conn, deal_id, promoted_id)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn) -> Deal:
    return _get_deal(conn, deal_id)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, body: DealPatch, conn: Conn) -> SavedDeal:
    _get_deal(conn, deal_id)
    sent = body.model_dump(exclude_unset=True)
    _check_links(conn, sent)
    promoted_id = deal_rules.update_deal(conn, deal_id, sent)
    return _saved_deal(conn, deal_id, promoted_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn) -> Response:
    _get_deal(conn, deal_id)
    deal_rules.delete_deal(conn, deal_id)
    return Response(status_code=204)


@router.get("/{deal_id}/delete-impact")
def get_delete_impact(deal_id: int, conn: Conn) -> DealDeleteImpact:
    """What deleting the deal deletes with it, for the dialog (DEL-1)."""
    _get_deal(conn, deal_id)
    return DealDeleteImpact(
        activity_count=count_rows(conn, activities, activities.c.deal_id == deal_id),
        stage_change_count=count_rows(conn, stage_changes, stage_changes.c.deal_id == deal_id),
    )


@router.get("/{deal_id}/timeline")
def get_timeline(deal_id: int, conn: Conn) -> list[TimelineEntry]:
    _get_deal(conn, deal_id)
    return deal_timeline(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: MoveRequest, conn: Conn) -> MoveReply:
    _get_deal(conn, deal_id)
    promoted_id = deal_rules.move_deal(conn, deal_id, body.stage, body.index, body.close_date)
    return MoveReply(deal=_get_deal(conn, deal_id), promoted_contact=_promoted_contact(conn, promoted_id))
