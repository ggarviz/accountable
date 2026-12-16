"""B-30 to B-38: the dashboard's figures (DASH-2 to DASH-8)."""

import pytest

from backend.tests.helpers import TODAY, Api, days


def closed_deal(api: Api, stage: str, close_date: str, dollars: int, name: str = "Closed") -> dict:
    return api.deal(name=name, stage=stage, close_date=close_date, value_cents=dollars * 100)


def test_b30_with_no_range_the_dashboard_covers_the_last_12_months(api: Api):
    """DASH-2: the current month and the 11 before it."""
    dashboard = api.get("/dashboard")

    assert dashboard["range"] == {"from": "2026-01", "to": "2026-12"}
    assert dashboard["today"] == TODAY.isoformat()
    assert [m["month"] for m in dashboard["months"]] == [f"2026-{n:02d}" for n in range(1, 13)]


def test_b30_one_end_of_the_range_can_be_given(api: Api):
    """DASH-2: a range runs from one month to another, and either end may be left out."""
    assert api.get("/dashboard", to="2026-06")["range"] == {"from": "2025-07", "to": "2026-06"}
    assert api.get("/dashboard", **{"from": "2026-10"})["range"] == {"from": "2026-10", "to": "2026-12"}


def test_b31_results_count_deals_by_the_month_of_their_close_date_inside_the_range(api: Api):
    """DASH-3: open deals and deals closed outside the range don't count."""
    closed_deal(api, "won", "2026-03-01", 10_000)
    closed_deal(api, "won", "2026-04-30", 20_000)
    closed_deal(api, "won", "2026-05-15", 5_000)
    closed_deal(api, "lost", "2026-04-02", 7_000)
    closed_deal(api, "won", "2026-02-28", 99_000)
    closed_deal(api, "lost", "2026-06-01", 99_000)
    api.deal(name="Open", stage="negotiation", close_date="2026-04-10", value_cents=99_000_00)

    results = api.get("/dashboard", **{"from": "2026-03", "to": "2026-05"})["results"]

    assert {key: results[key] for key in ("revenue_won_cents", "deals_won", "deals_lost", "win_rate_percent")} == {
        "revenue_won_cents": 3_500_000,
        "deals_won": 3,
        "deals_lost": 1,
        "win_rate_percent": 75,
    }


def test_b32_average_deal_won_and_best_month(api: Api):
    """DASH-3: the average rounds half up, and the best month is the latest on a tie."""
    closed_deal(api, "won", "2026-03-10", 100)
    api.deal(name="Two cents", stage="won", close_date="2026-04-20", value_cents=2)
    closed_deal(api, "won", "2026-05-10", 50)
    closed_deal(api, "won", "2026-05-11", 50)
    closed_deal(api, "lost", "2026-06-10", 900)

    results = api.get("/dashboard")["results"]

    assert results["average_won_cents"] == 5_001  # $200.02 over 4 deals is $50.005
    assert results["best_month"] == {"month": "2026-05", "revenue_won_cents": 10_000}
    assert results["win_rate_percent"] == 80


def test_b32_nothing_won_gives_nulls_and_nothing_closed_gives_no_win_rate(api: Api):
    """DASH-3: the page shows "None yet"."""
    empty = api.get("/dashboard")["results"]
    assert empty == {
        "revenue_won_cents": 0,
        "deals_won": 0,
        "deals_lost": 0,
        "win_rate_percent": None,
        "average_won_cents": None,
        "best_month": None,
    }

    closed_deal(api, "lost", "2026-08-10", 900)
    only_lost = api.get("/dashboard")["results"]
    assert (only_lost["win_rate_percent"], only_lost["average_won_cents"], only_lost["best_month"]) == (0, None, None)


def test_b33_every_month_of_the_range_is_there_with_zeros(api: Api):
    """DASH-5."""
    closed_deal(api, "won", "2026-11-03", 1_000)
    closed_deal(api, "won", "2026-11-20", 2_000)
    closed_deal(api, "lost", "2027-01-05", 3_000)

    months = api.get("/dashboard", **{"from": "2026-10", "to": "2027-02"})["months"]

    assert months == [
        {"month": "2026-10", "revenue_won_cents": 0, "won": 0, "lost": 0},
        {"month": "2026-11", "revenue_won_cents": 300_000, "won": 2, "lost": 0},
        {"month": "2026-12", "revenue_won_cents": 0, "won": 0, "lost": 0},
        {"month": "2027-01", "revenue_won_cents": 0, "won": 0, "lost": 1},
        {"month": "2027-02", "revenue_won_cents": 0, "won": 0, "lost": 0},
    ]


def test_b34_the_open_figures_are_the_same_whatever_the_range(api: Api):
    """DASH-4, Decision 6: value, expected revenue, count, and each open stage's share of the open value."""
    api.deal(name="New", value_cents=14_800_000, close_date="2025-01-10")
    api.deal(name="Proposal", stage="proposal", value_cents=3_600_000, close_date="2027-06-01")
    api.deal(name="Negotiation", stage="negotiation", value_cents=5_450_000, probability=80)
    closed_deal(api, "won", "2026-12-01", 100_000)

    this_year = api.get("/dashboard")["open"]
    long_ago = api.get("/dashboard", **{"from": "2020-01", "to": "2020-03"})["open"]

    assert this_year == long_ago
    assert (this_year["value_cents"], this_year["count"]) == (23_850_000, 3)
    assert this_year["expected_cents"] == 1_480_000 + 1_800_000 + 4_360_000
    assert [(s["stage"], s["count"], s["value_cents"], s["expected_cents"], s["share_percent"]) for s in this_year["stages"]] == [
        ("new", 1, 14_800_000, 1_480_000, 62),
        ("qualified", 0, 0, 0, 0),
        ("proposal", 1, 3_600_000, 1_800_000, 15),
        ("negotiation", 1, 5_450_000, 4_360_000, 23),
    ]


def test_b35_the_funnel_counts_deals_created_in_the_range_up_to_their_furthest_stage(api: Api, monkeypatch):
    """DASH-6: count, value, and the share by count that went on from the stage before."""
    api.deal(name="Stayed new", value_cents=100)
    went_to_proposal = api.deal(name="Went to proposal", value_cents=200)
    api.move(went_to_proposal["id"], "proposal")
    api.move(went_to_proposal["id"], "qualified")
    won = api.deal(name="Won", value_cents=400)
    api.move(won["id"], "negotiation")
    api.move(won["id"], "won")
    lost = api.deal(name="Lost at qualified", value_cents=800)
    api.move(lost["id"], "qualified")
    api.move(lost["id"], "lost")
    monkeypatch.setenv("ACCOUNTABLE_TODAY", "2025-06-15")
    api.deal(name="Created last year", stage="negotiation", value_cents=1_600)
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())

    funnel = api.get("/dashboard")["funnel"]

    assert [(f["stage"], f["count"], f["value_cents"], f["share_from_previous_percent"]) for f in funnel] == [
        ("new", 4, 1_500, None),
        ("qualified", 3, 1_400, 75),
        ("proposal", 2, 600, 67),
        ("negotiation", 1, 400, 50),
        ("won", 1, 400, 100),
    ]
    last_year = api.get("/dashboard", **{"from": "2025-01", "to": "2025-12"})["funnel"]
    assert [f["count"] for f in last_year] == [1, 1, 1, 1, 0]
    assert last_year[-1]["share_from_previous_percent"] == 0


def test_b35_an_empty_funnel_has_no_shares(api: Api):
    """DASH-6."""
    funnel = api.get("/dashboard")["funnel"]
    assert [(f["count"], f["share_from_previous_percent"]) for f in funnel] == [(0, None)] * 5


def test_b36_follow_ups_overdue_first_then_by_date_within_14_days(api: Api):
    """DASH-7, ACT-4: today and today + 14 are in; today + 15 and done ones are out."""
    maria = api.contact("Maria", last_name="Chen")
    deal = api.deal()
    for offset in (14, 15, 0, -3, -40):
        api.activity(f"Due {offset}", contact_id=maria["id"], type="call", follow_up_date=days(offset))
    api.activity("On the deal", deal_id=deal["id"], type="email", follow_up_date=days(3))
    api.activity("Done", contact_id=maria["id"], follow_up_date=days(-1), follow_up_done=True)
    api.activity("No follow-up", contact_id=maria["id"])

    follow_ups = api.get("/dashboard")["follow_ups"]

    assert [(f["description"], f["follow_up_date"], f["days"]) for f in follow_ups] == [
        ("Due -40", days(-40), -40),
        ("Due -3", days(-3), -3),
        ("Due 0", days(0), 0),
        ("On the deal", days(3), 3),
        ("Due 14", days(14), 14),
    ]
    assert follow_ups[0]["type"] == "call"
    assert follow_ups[0]["related"] == {"type": "contact", "id": maria["id"], "name": "Maria Chen"}
    assert follow_ups[3]["related"] == {"type": "deal", "id": deal["id"], "name": "Website redesign"}


def test_b37_recent_activity_gives_the_10_newest_entries_up_to_now(api: Api):
    """DASH-8: activities and stage changes across all records, each with its record."""
    maria = api.contact("Maria", last_name="Chen")
    deal = api.deal()
    for day in range(1, 12):
        api.activity(f"Call {day}", contact_id=maria["id"], occurred_at=f"2026-12-{day:02d}T17:00:00Z")
    api.activity("Planned", deal_id=deal["id"], occurred_at="2026-12-20T17:00:00Z")
    api.move(deal["id"], "proposal")

    recent = api.get("/dashboard")["recent"]

    assert len(recent) == 10
    assert recent[0]["kind"] == "stage_change"
    assert recent[0]["related"] == {"type": "deal", "id": deal["id"], "name": "Website redesign"}
    assert [e["description"] for e in recent[1:]] == [f"Call {day}" for day in range(11, 2, -1)]
    assert recent[1]["related"]["name"] == "Maria Chen"


@pytest.mark.parametrize(
    "params",
    [
        {"from": "2026-06", "to": "2026-05"},
        {"from": "2026-13"},
        {"to": "2026-1"},
        {"from": "June 2026"},
        {"to": "2026-06-01"},
        {"from": "0000-01"},
    ],
)
def test_b38_a_bad_range_gets_422(api: Api, params):
    """DASH-2."""
    response = api.client.get("/api/dashboard", params=params)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][0] == "query"
