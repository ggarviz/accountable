"""The deal rules of spec 2.7 (RULE-1 to RULE-8), and the stage table they use.

This is the only place the deal rules live. Every change to a deal goes through it: creating,
editing, moving on the board and deleting. The routes check that the deal and its links exist first.
"""

from datetime import date, datetime, timedelta
from typing import Any, Literal

from sqlalchemy import Connection, Row, delete, insert, select, update

from backend import settings
from backend.crm.tables import contacts, deals, stage_changes

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]

STAGES: tuple[Stage, ...] = ("new", "qualified", "proposal", "negotiation", "won", "lost")
"""The board's columns, in order (PIPE-1)."""

OPEN_STAGES: tuple[Stage, ...] = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES: tuple[Stage, ...] = ("won", "lost")

FUNNEL_STAGES: tuple[Stage, ...] = ("new", "qualified", "proposal", "negotiation", "won")
"""The order a deal moves forward in, for its furthest stage (RULE-7) and the funnel (DASH-6)."""

USUAL_PROBABILITY: dict[str, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
"""Each stage's usual probability of close, in percent (RULE-1)."""

REOPEN_DAYS = 30
"""A reopened deal with no close date given closes this many days from today (RULE-4)."""


def expected_cents(value_cents: int, probability: int) -> int:
    """Expected revenue: the value times the probability, rounded half up to the cent (RULE-6)."""
    return (value_cents * probability + 50) // 100


def days_late(stage: str, close_date: date, today: date) -> int:
    """How many days an open deal is past its close date; 0 when it isn't late (DEAL-4)."""
    if stage in OPEN_STAGES and close_date < today:
        return (today - close_date).days
    return 0


def first_furthest(stage: str) -> str:
    """The furthest stage of a new deal: its stage, or New for a deal created at Lost (RULE-7)."""
    return "new" if stage == "lost" else stage


def furthest_after(furthest: str, stage: str) -> str:
    """The furthest stage after a move to `stage`. Moving back or to Lost doesn't lower it (RULE-7)."""
    if stage == "lost":
        return furthest
    return max(furthest, stage, key=FUNNEL_STAGES.index)


def create_deal(conn: Connection, fields: dict[str, Any]) -> tuple[int, int | None]:
    """Create a deal at the top of its column (RULE-1, RULE-5, RULE-7, RULE-8).

    Creating a deal at any stage adds no stage change. Creating it at Won makes its main contact a customer.
    Returns the deal's id, and the id of a contact who became a customer, if any.
    """
    stage = fields.get("stage") or "new"
    probability = fields.get("probability")
    if probability is None:
        probability = USUAL_PROBABILITY[stage]
    moment = settings.now()
    values = fields | {
        "stage": stage,
        "probability": probability,
        "position": 0,
        "furthest_stage": first_furthest(stage),
        "created_at": moment,
        "updated_at": moment,
    }
    deal_id = conn.execute(insert(deals).values(values)).inserted_primary_key[0]
    _renumber(conn, [deal_id, *_column(conn, stage, without=deal_id)])
    promoted_id = promote_to_customer(conn, fields.get("main_contact_id")) if stage == "won" else None
    return deal_id, promoted_id


def update_deal(conn: Connection, deal_id: int, sent: dict[str, Any]) -> int | None:
    """Save the fields in `sent`, the ones a form changed (RULE-2 to RULE-5, RULE-7, RULE-8).

    A stage change takes the new stage's usual probability and close date unless the same save sends
    them, and puts the deal at the top of its new column.
    Returns the id of a contact who became a customer, if any.
    """
    deal = _get(conn, deal_id)
    stage = sent.get("stage", deal.stage)
    moment = settings.now()
    values = dict(sent) | {"updated_at": moment}
    if stage != deal.stage:
        values |= _stage_change_values(deal, stage, sent)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(values))
    if stage != deal.stage:
        _record_stage_change(conn, deal_id, deal.stage, stage, moment)
        _renumber(conn, _column(conn, deal.stage))
        _renumber(conn, [deal_id, *_column(conn, stage, without=deal_id)])
    contact_id = values.get("main_contact_id", deal.main_contact_id)
    if stage == "won" and (deal.stage != "won" or contact_id != deal.main_contact_id):
        return promote_to_customer(conn, contact_id)
    return None


def move_deal(conn: Connection, deal_id: int, stage: str, index: int, close_date: date | None) -> int | None:
    """Put the deal at place `index` of the `stage` column and renumber the columns (PIPE-2).

    A place past the end puts it last. A move to another column is a stage change (RULE-1 to RULE-5,
    RULE-7). `close_date` is used only when a Won or Lost deal reopens (RULE-4).
    Returns the id of a contact who became a customer, if any.
    """
    deal = _get(conn, deal_id)
    column = _column(conn, stage, without=deal_id)
    index = min(index, len(column))
    if stage == deal.stage:
        _renumber(conn, [*column[:index], deal_id, *column[index:]])
        return None
    reopening = deal.stage in CLOSED_STAGES and stage in OPEN_STAGES
    sent = {"close_date": close_date} if reopening and close_date is not None else {}
    moment = settings.now()
    values = _stage_change_values(deal, stage, sent) | sent | {"updated_at": moment}
    conn.execute(update(deals).where(deals.c.id == deal_id).values(values))
    _record_stage_change(conn, deal_id, deal.stage, stage, moment)
    _renumber(conn, _column(conn, deal.stage))
    _renumber(conn, [*column[:index], deal_id, *column[index:]])
    if stage == "won":
        return promote_to_customer(conn, deal.main_contact_id)
    return None


def delete_deal(conn: Connection, deal_id: int) -> None:
    """Delete the deal, with its activities and stage changes, and close the gap in its column (DEL-4)."""
    deal = _get(conn, deal_id)
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    _renumber(conn, _column(conn, deal.stage))


def promote_to_customer(conn: Connection, contact_id: int | None) -> int | None:
    """Make the contact a customer (RULE-5). Returns its id if its status changed.

    Nothing here or anywhere else moves a status back.
    """
    if contact_id is None:
        return None
    result = conn.execute(
        update(contacts)
        .where(contacts.c.id == contact_id, contacts.c.status != "customer")
        .values(status="customer", updated_at=settings.now())
    )
    return contact_id if result.rowcount else None


def _stage_change_values(deal: Row, stage: str, sent: dict[str, Any]) -> dict[str, Any]:
    """The fields a stage change sets, apart from those the same save sends (RULE-2, RULE-4, RULE-7)."""
    values: dict[str, Any] = {"stage": stage, "furthest_stage": furthest_after(deal.furthest_stage, stage)}
    if sent.get("probability") is None:
        values["probability"] = USUAL_PROBABILITY[stage]
    if sent.get("close_date") is None:
        today = settings.today()
        if stage in CLOSED_STAGES:
            values["close_date"] = today
        elif deal.stage in CLOSED_STAGES:
            values["close_date"] = today + timedelta(days=REOPEN_DAYS)
    return values


def _record_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str, moment: datetime) -> None:
    """Add the stage change to the deal's history (RULE-3)."""
    conn.execute(
        insert(stage_changes).values(
            deal_id=deal_id,
            from_stage=from_stage,
            to_stage=to_stage,
            changed_at=moment,
            created_at=moment,
            updated_at=moment,
        )
    )


def _get(conn: Connection, deal_id: int) -> Row:
    deal = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if deal is None:
        raise LookupError(f"Deal {deal_id} doesn't exist")
    return deal


def _column(conn: Connection, stage: str, without: int | None = None) -> list[int]:
    """The ids of the deals in a stage's column, top first."""
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    if without is not None:
        query = query.where(deals.c.id != without)
    return list(conn.scalars(query))


def _renumber(conn: Connection, ids: list[int]) -> None:
    """Give the deals the places 0 to n - 1 in the order given (RULE-8)."""
    current = dict(conn.execute(select(deals.c.id, deals.c.position).where(deals.c.id.in_(ids))).all())
    for position, deal_id in enumerate(ids):
        if current.get(deal_id) != position:
            conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))
