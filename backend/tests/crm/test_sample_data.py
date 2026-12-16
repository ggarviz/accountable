"""B-39 to B-41: the sample data (SAMPLE-1 to SAMPLE-4)."""

from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import crm, db
from backend.crm.deal_rules import FUNNEL_STAGES, OPEN_STAGES, first_furthest, furthest_after
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.main import create_app
from backend.tests.helpers import TODAY, Api, local_date


@pytest.fixture
def sample(db_path: Path):
    """A client on a new database, which start-up fills with the sample data."""
    with TestClient(create_app()) as client:
        yield Api(client)


def test_b39_the_sample_data_has_the_right_shape(sample: Api):
    """SAMPLE-1, SAMPLE-2."""
    organizations = sample.get("/organizations")
    contacts = sample.get("/contacts")
    deals = sample.get("/deals")
    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    stages = Counter(d["stage"] for d in deals)

    assert 10 <= len(organizations) <= 14
    assert len({o["industry"] for o in organizations}) == len(organizations)
    assert 35 <= len(contacts) <= 45
    assert set(Counter(c["status"] for c in contacts)) == {"lead", "qualified", "customer"}
    assert 2 <= sum(c["organization_id"] is None for c in contacts) <= 6
    assert 40 <= len(deals) <= 50
    assert 18 <= len(open_deals) <= 22
    assert set(stages) >= set(OPEN_STAGES) and 16 <= stages["won"] <= 20 and 6 <= stages["lost"] <= 10
    assert 3 <= sum(d["late"] for d in deals) <= 4
    assert sum(date.fromisoformat(d["close_date"]) <= TODAY + timedelta(days=122) for d in open_deals) >= 0.8 * len(open_deals)
    assert min(d["value_cents"] for d in deals) == 200_000
    assert max(d["value_cents"] for d in deals) == 12_000_000
    assert any(d["organization_id"] is None for d in deals)
    assert any(d["main_contact_id"] is None for d in deals)
    assert all(m["won"] >= 1 for m in sample.get("/dashboard")["months"])


def test_b39_the_dashboard_matches_the_mockup(sample: Api):
    """SAMPLE-2, plan choice 8: the default range shows the mockup's figures."""
    dashboard = sample.get("/dashboard")

    assert [m["revenue_won_cents"] // 100 for m in dashboard["months"]] == [
        24500, 61200, 18750, 72400, 35900, 84300, 29600, 66150, 91800, 47250, 108400, 39500,
    ]
    assert dashboard["open"]["value_cents"] == 77_000_000
    assert dashboard["open"]["expected_cents"] == 33_030_000


def utc_date(moment: str) -> date:
    return datetime.fromisoformat(moment).date()


def test_b40_the_activities_and_histories_hold_together(sample: Api):
    """SAMPLE-3, RULE-5, RULE-7: and nothing in the past is later than today."""
    deals = sample.get("/deals")
    contact_status = {c["id"]: c["status"] for c in sample.get("/contacts")}
    for deal in deals:
        timeline = sample.get(f"/deals/{deal['id']}/timeline")
        changes = [e for e in reversed(timeline) if e["kind"] == "stage_change"]
        path = [changes[0]["from_stage"]] if changes else [deal["stage"]]
        for change in changes:
            assert change["from_stage"] == path[-1]
            path.append(change["to_stage"])
        furthest = first_furthest(path[0])
        for stage in path[1:]:
            furthest = furthest_after(furthest, stage)
        assert path[-1] == deal["stage"], deal["name"]
        assert furthest == deal["furthest_stage"], deal["name"]

        # The sample data is written in days at UTC times, so these checks use UTC dates.
        created = utc_date(deal["created_at"])
        change_days = [utc_date(change["at"]) for change in changes]
        assert all(created <= day < TODAY for day in change_days), deal["name"]
        assert all(created <= utc_date(e["at"]) for e in timeline), deal["name"]
        if deal["stage"] not in OPEN_STAGES:
            close = date.fromisoformat(deal["close_date"])
            assert all(utc_date(e["at"]) <= close for e in timeline), deal["name"]
            assert not changes or change_days[-1] == close, deal["name"]
        if deal["stage"] == "won" and deal["main_contact_id"] is not None:
            assert contact_status[deal["main_contact_id"]] == "customer", deal["name"]

    for stage in FUNNEL_STAGES + ("lost",):
        positions = sorted(d["position"] for d in deals if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_b40_activities_of_every_type_and_follow_ups_in_every_state(db_path: Path):
    """SAMPLE-1, SAMPLE-3: about 150 activities; 4 follow-ups overdue, 6 in the next 14 days, some later, some done."""
    with TestClient(create_app()):
        pass
    engine = db.make_engine(db_path)
    with engine.connect() as conn:
        rows = conn.execute(select(activities)).all()
    engine.dispose()

    assert 130 <= len(rows) <= 170
    assert set(Counter(row.type for row in rows)) == {"note", "call", "email"}
    assert all(local_date(row.occurred_at.isoformat()) <= TODAY for row in rows)
    open_follow_ups = [(row.follow_up_date - TODAY).days for row in rows if row.follow_up_date and not row.follow_up_done]
    assert sum(d < 0 for d in open_follow_ups) == 4
    assert sum(0 <= d <= 14 for d in open_follow_ups) == 6
    assert sum(d > 14 for d in open_follow_ups) >= 2
    assert sum(bool(row.follow_up_date and row.follow_up_done) for row in rows) >= 2


def dump(path: Path, today: date) -> dict[str, list[tuple]]:
    """Load the sample data for `today` into a new database at `path`, and read back every row."""
    engine = db.make_engine(path)
    db.create_tables(engine)
    with engine.begin() as conn:
        crm.load_sample_data(conn, today)
    with engine.connect() as conn:
        rows = {
            table.name: [tuple(row) for row in conn.execute(select(table).order_by(table.c.id))]
            for table in (organizations, contacts, deals, stage_changes, activities)
        }
    engine.dispose()
    return rows


def shifted(value: object, by: timedelta) -> object:
    return value + by if isinstance(value, (date, datetime)) else value


def test_b41_the_same_data_loads_every_time_shifted_to_that_day(tmp_path: Path):
    """SAMPLE-4."""
    first = dump(tmp_path / "first.db", TODAY)
    again = dump(tmp_path / "again.db", TODAY)
    later_day = TODAY + timedelta(days=100)
    later = dump(tmp_path / "later.db", later_day)

    assert first == again
    assert later == {
        table: [tuple(shifted(value, later_day - TODAY) for value in row) for row in rows]
        for table, rows in first.items()
    }
