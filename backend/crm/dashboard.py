"""The dashboard (DASH): `GET /api/dashboard` and its figures, DASH-3 to DASH-8.

The results, the monthly charts and the funnel follow the chosen range. The open pipeline and the
follow-ups are about today, whatever the range.
"""

import calendar
import re
from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Connection, select

from backend import settings
from backend.api import Conn, invalid
from backend.crm.activities import FollowUp, TimelineEntry, follow_ups_due, timeline
from backend.crm.deal_rules import CLOSED_STAGES, FUNNEL_STAGES, OPEN_STAGES, Stage, expected_cents
from backend.crm.tables import activities, deals, stage_changes

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

FOLLOW_UP_DAYS = 14
"""Follow-ups due up to this many days from today are shown (DASH-7)."""

RECENT_COUNT = 10
"""How many entries recent activity shows (DASH-8)."""

_MONTH = re.compile(r"([1-9]\d{3})-(0[1-9]|1[0-2])")


class MonthRange(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: str = Field(alias="from")
    to: str


class BestMonth(BaseModel):
    month: str
    revenue_won_cents: int


class Results(BaseModel):
    revenue_won_cents: int
    deals_won: int
    deals_lost: int
    win_rate_percent: int | None
    """Null when no deal was won in the range, even when some were lost."""
    average_won_cents: int | None
    """Null when no deal was won in the range."""
    best_month: BestMonth | None
    """The month with the most revenue won, the latest on a tie. Null when no deal was won."""


class Month(BaseModel):
    month: str
    revenue_won_cents: int
    won: int
    lost: int


class OpenStage(BaseModel):
    stage: Stage
    count: int
    value_cents: int
    expected_cents: int
    share_percent: int
    """The stage's share of the open value."""


class OpenPipeline(BaseModel):
    value_cents: int
    expected_cents: int
    count: int
    stages: list[OpenStage]


class FunnelStage(BaseModel):
    stage: Stage
    count: int
    value_cents: int
    share_from_previous_percent: int | None
    """The share, by count, of the stage before that went on to this one. Null for New."""


class Dashboard(BaseModel):
    range: MonthRange
    today: date
    results: Results
    months: list[Month]
    open: OpenPipeline
    funnel: list[FunnelStage]
    follow_ups: list[FollowUp]
    recent: list[TimelineEntry]


def _percent(part: int, whole: int) -> int:
    """`part` as a whole percentage of `whole`, rounded half up."""
    return (200 * part + whole) // (2 * whole)


def _month_number(value: str, field: str) -> int:
    """A month such as 2026-03 as a count of months, so ranges can be stepped through."""
    match = _MONTH.fullmatch(value)
    if match is None:
        raise invalid(field, "Use a month written as YYYY-MM, such as 2026-03", where="query")
    return int(match[1]) * 12 + int(match[2]) - 1


def _month_name(number: int) -> str:
    return f"{number // 12:04d}-{number % 12 + 1:02d}"


def _first_day(number: int) -> date:
    return date(number // 12, number % 12 + 1, 1)


def _last_day(number: int) -> date:
    year, month = number // 12, number % 12 + 1
    return date(year, month, calendar.monthrange(year, month)[1])


@router.get("")
def get_dashboard(
    conn: Conn,
    from_: Annotated[str | None, Query(alias="from")] = None,
    to: str | None = None,
) -> Dashboard:
    """All the dashboard's figures. Left out, the range is the last 12 months, this one included (DASH-2)."""
    today = settings.today()
    last = _month_number(to, "to") if to is not None else today.year * 12 + today.month - 1
    first = _month_number(from_, "from") if from_ is not None else last - 11
    if first > last:
        raise invalid("from", "The range has to start before it ends", where="query")
    month_names = [_month_name(number) for number in range(first, last + 1)]
    start, end = _first_day(first), _last_day(last)
    results, months = _results(conn, month_names, start, end)
    return Dashboard(
        range=MonthRange(from_=month_names[0], to=month_names[-1]),
        today=today,
        results=results,
        months=months,
        open=_open_pipeline(conn),
        funnel=_funnel(conn, start, end),
        follow_ups=follow_ups_due(conn, today, today + timedelta(days=FOLLOW_UP_DAYS)),
        recent=_recent(conn),
    )


def _results(conn: Connection, month_names: list[str], start: date, end: date) -> tuple[Results, list[Month]]:
    """Revenue won, deals won and lost, by the month of their close date (DASH-3, DASH-5)."""
    months = {name: Month(month=name, revenue_won_cents=0, won=0, lost=0) for name in month_names}
    closed = conn.execute(
        select(deals.c.stage, deals.c.value_cents, deals.c.close_date).where(
            deals.c.stage.in_(CLOSED_STAGES), deals.c.close_date >= start, deals.c.close_date <= end
        )
    )
    for stage, value_cents, close_date in closed:
        month = months[f"{close_date.year:04d}-{close_date.month:02d}"]
        if stage == "won":
            month.won += 1
            month.revenue_won_cents += value_cents
        else:
            month.lost += 1
    won = sum(month.won for month in months.values())
    lost = sum(month.lost for month in months.values())
    revenue = sum(month.revenue_won_cents for month in months.values())
    best = max(
        (month for month in months.values() if month.won),
        key=lambda month: (month.revenue_won_cents, month.month),
        default=None,
    )
    results = Results(
        revenue_won_cents=revenue,
        deals_won=won,
        deals_lost=lost,
        win_rate_percent=_percent(won, won + lost) if won else None,
        average_won_cents=(2 * revenue + won) // (2 * won) if won else None,
        best_month=BestMonth(month=best.month, revenue_won_cents=best.revenue_won_cents) if best else None,
    )
    return results, list(months.values())


def _open_pipeline(conn: Connection) -> OpenPipeline:
    """The open deals today: their value, expected revenue and count, in total and by stage (DASH-4)."""
    stages = {
        stage: OpenStage(stage=stage, count=0, value_cents=0, expected_cents=0, share_percent=0)
        for stage in OPEN_STAGES
    }
    rows = conn.execute(
        select(deals.c.stage, deals.c.value_cents, deals.c.probability).where(deals.c.stage.in_(OPEN_STAGES))
    )
    for stage, value_cents, probability in rows:
        stages[stage].count += 1
        stages[stage].value_cents += value_cents
        stages[stage].expected_cents += expected_cents(value_cents, probability)
    total = sum(stage.value_cents for stage in stages.values())
    for stage in stages.values():
        stage.share_percent = _percent(stage.value_cents, total) if total else 0
    return OpenPipeline(
        value_cents=total,
        expected_cents=sum(stage.expected_cents for stage in stages.values()),
        count=sum(stage.count for stage in stages.values()),
        stages=list(stages.values()),
    )


def _funnel(conn: Connection, start: date, end: date) -> list[FunnelStage]:
    """For deals created in the range: how many reached at least each stage, and their value (DASH-6)."""
    rows = conn.execute(select(deals.c.furthest_stage, deals.c.value_cents, deals.c.created_at))
    reached = [
        (FUNNEL_STAGES.index(furthest), value_cents)
        for furthest, value_cents, created_at in rows
        if start <= created_at.astimezone().date() <= end
    ]
    funnel: list[FunnelStage] = []
    for index, stage in enumerate(FUNNEL_STAGES):
        values = [value_cents for furthest, value_cents in reached if furthest >= index]
        previous = funnel[-1].count if funnel else None
        funnel.append(
            FunnelStage(
                stage=stage,
                count=len(values),
                value_cents=sum(values),
                share_from_previous_percent=_percent(len(values), previous) if previous else None,
            )
        )
    return funnel


def _recent(conn: Connection) -> list[TimelineEntry]:
    """The newest activities and stage changes across all records, up to now (DASH-8)."""
    moment = settings.now()
    return timeline(
        conn,
        activities.c.occurred_at <= moment,
        stage_changes.c.changed_at <= moment,
        limit=RECENT_COUNT,
    )
