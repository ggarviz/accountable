"""Activities and follow-ups (ACT-1 to ACT-4), and the three timelines of ACT-5.

The organization, contact and deal routes serve the timelines; the dashboard uses the follow-ups and
the newest entries.
"""

from datetime import date, datetime
from typing import Any, Literal

from fastapi import APIRouter, Response
from pydantic import AwareDatetime, BaseModel, ConfigDict, model_validator
from pydantic_core import PydanticCustomError
from sqlalchemy import Connection, ColumnElement, Row, delete, insert, or_, select, update

from backend import settings
from backend.api import Conn, RequiredText, check_exists, not_found
from backend.crm.deal_rules import Stage
from backend.crm.tables import activities, contacts, deals, full_name, stage_changes

router = APIRouter(prefix="/activities", tags=["activities"])

ActivityType = Literal["note", "call", "email"]


class ActivityCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    type: ActivityType = "note"
    contact_id: int | None = None
    deal_id: int | None = None
    description: RequiredText
    occurred_at: AwareDatetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False

    @model_validator(mode="after")
    def one_record(self) -> "ActivityCreate":
        if (self.contact_id is None) == (self.deal_id is None):
            raise PydanticCustomError("one_record", "Give a contact_id or a deal_id, but not both")
        return self


class ActivityPatch(BaseModel):
    """The fields sent are saved. Leaving a field out keeps it; follow_up_date can be cleared with null."""

    model_config = ConfigDict(extra="forbid")

    type: ActivityType = None  # type: ignore[assignment]
    description: RequiredText = None  # type: ignore[assignment]
    occurred_at: AwareDatetime = None  # type: ignore[assignment]
    follow_up_date: date | None = None
    follow_up_done: bool = None  # type: ignore[assignment]


class Related(BaseModel):
    """The record an entry belongs to."""

    type: Literal["contact", "deal"]
    id: int
    name: str


class ActivityEntry(BaseModel):
    kind: Literal["activity"] = "activity"
    id: int
    at: datetime
    type: ActivityType
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    overdue: bool
    """A follow-up that isn't done and whose date is before today (ACT-4)."""
    contact_id: int | None
    deal_id: int | None
    related: Related


class StageChangeEntry(BaseModel):
    kind: Literal["stage_change"] = "stage_change"
    id: int
    at: datetime
    deal_id: int
    from_stage: Stage
    to_stage: Stage
    related: Related


TimelineEntry = ActivityEntry | StageChangeEntry


class FollowUp(BaseModel):
    activity_id: int
    type: ActivityType
    description: str
    follow_up_date: date
    days: int
    """Days from today to the follow-up date: negative when overdue, 0 today."""
    related: Related


# Aliases, so a query's own subqueries on contacts and deals aren't tied to these joins.
_activity_contact = contacts.alias("activity_contact")
_activity_deal = deals.alias("activity_deal")
_changed_deal = deals.alias("changed_deal")


def _activity_query():
    return select(
        activities,
        full_name(_activity_contact).label("contact_name"),
        _activity_deal.c.name.label("deal_name"),
    ).select_from(
        activities.outerjoin(_activity_contact, activities.c.contact_id == _activity_contact.c.id).outerjoin(
            _activity_deal, activities.c.deal_id == _activity_deal.c.id
        )
    )


def _related(row: Row) -> Related:
    if row.contact_id is not None:
        return Related(type="contact", id=row.contact_id, name=row.contact_name)
    return Related(type="deal", id=row.deal_id, name=row.deal_name)


def _activity_entry(row: Row) -> ActivityEntry:
    overdue = row.follow_up_date is not None and not row.follow_up_done and row.follow_up_date < settings.today()
    return ActivityEntry(**row._mapping, at=row.occurred_at, overdue=overdue, related=_related(row))


def _stage_change_entry(row: Row) -> StageChangeEntry:
    return StageChangeEntry(
        **row._mapping,
        at=row.changed_at,
        related=Related(type="deal", id=row.deal_id, name=row.deal_name),
    )


def timeline(
    conn: Connection,
    activity_filter: ColumnElement[bool],
    stage_change_filter: ColumnElement[bool] | None = None,
    limit: int | None = None,
) -> list[TimelineEntry]:
    """The activities and stage changes that match the filters, newest first."""
    activity_query = (
        _activity_query().where(activity_filter).order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )
    entries: list[TimelineEntry] = [_activity_entry(row) for row in conn.execute(activity_query.limit(limit))]
    if stage_change_filter is not None:
        change_query = (
            select(stage_changes, _changed_deal.c.name.label("deal_name"))
            .join(_changed_deal, stage_changes.c.deal_id == _changed_deal.c.id)
            .where(stage_change_filter)
            .order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc())
        )
        entries += [_stage_change_entry(row) for row in conn.execute(change_query.limit(limit))]
    entries.sort(key=lambda entry: (entry.at, entry.id), reverse=True)
    return entries[:limit] if limit is not None else entries


def deal_timeline(conn: Connection, deal_id: int) -> list[TimelineEntry]:
    """The activities logged on the deal, and its stage changes."""
    return timeline(conn, activities.c.deal_id == deal_id, stage_changes.c.deal_id == deal_id)


def contact_timeline(conn: Connection, contact_id: int) -> list[TimelineEntry]:
    """The activities logged on the contact, and on the deals they are the main contact for now."""
    their_deals = select(deals.c.id).where(deals.c.main_contact_id == contact_id)
    return timeline(conn, or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals)))


def organization_timeline(conn: Connection, organization_id: int) -> list[TimelineEntry]:
    """Everything in the timelines of the organization's contacts and deals, each entry once."""
    its_contacts = select(contacts.c.id).where(contacts.c.organization_id == organization_id)
    its_deals = select(deals.c.id).where(deals.c.organization_id == organization_id)
    its_contacts_deals = select(deals.c.id).where(deals.c.main_contact_id.in_(its_contacts))
    return timeline(
        conn,
        or_(
            activities.c.contact_id.in_(its_contacts),
            activities.c.deal_id.in_(its_deals),
            activities.c.deal_id.in_(its_contacts_deals),
        ),
        stage_changes.c.deal_id.in_(its_deals),
    )


def follow_ups_due(conn: Connection, today: date, until: date) -> list[FollowUp]:
    """Follow-ups not done that are overdue or due by `until`, overdue first, then by date (DASH-7, ACT-4)."""
    query = (
        _activity_query()
        .where(
            activities.c.follow_up_date.is_not(None),
            activities.c.follow_up_done.is_(False),
            activities.c.follow_up_date <= until,
        )
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    return [
        FollowUp(
            activity_id=row.id,
            type=row.type,
            description=row.description,
            follow_up_date=row.follow_up_date,
            days=(row.follow_up_date - today).days,
            related=_related(row),
        )
        for row in conn.execute(query)
    ]


def _get_entry(conn: Connection, activity_id: int) -> ActivityEntry:
    row = conn.execute(_activity_query().where(activities.c.id == activity_id)).first()
    if row is None:
        raise not_found("Activity")
    return _activity_entry(row)


@router.post("", status_code=201)
def create_activity(body: ActivityCreate, conn: Conn) -> ActivityEntry:
    check_exists(conn, contacts, body.contact_id, "contact_id", "Contact")
    check_exists(conn, deals, body.deal_id, "deal_id", "Deal")
    moment = settings.now()
    values: dict[str, Any] = body.model_dump() | {"created_at": moment, "updated_at": moment}
    values["occurred_at"] = body.occurred_at or moment
    activity_id = conn.execute(insert(activities).values(values)).inserted_primary_key[0]
    return _get_entry(conn, activity_id)


@router.patch("/{activity_id}")
def update_activity(activity_id: int, body: ActivityPatch, conn: Conn) -> ActivityEntry:
    _get_entry(conn, activity_id)
    values = body.model_dump(exclude_unset=True) | {"updated_at": settings.now()}
    conn.execute(update(activities).where(activities.c.id == activity_id).values(values))
    return _get_entry(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn) -> Response:
    _get_entry(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
    return Response(status_code=204)
