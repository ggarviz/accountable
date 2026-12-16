"""B-18, B-19, B-23, B-25 and B-44 for activities."""

import pytest

from backend.tests.helpers import TODAY, Api, days, local_date


def test_b18_an_activity_can_be_created_read_updated_and_deleted(api: Api):
    """ACT-1, ACT-2: a note by default, logged now by default. It's read through its record's timeline."""
    maria = api.contact("Maria", last_name="Chen")
    created = api.activity("Prefers calls after 3 PM", contact_id=maria["id"])

    assert (created["kind"], created["type"], created["follow_up_date"], created["follow_up_done"]) == (
        "activity",
        "note",
        None,
        False,
    )
    assert local_date(created["occurred_at"]) == TODAY
    assert created["related"] == {"type": "contact", "id": maria["id"], "name": "Maria Chen"}
    assert api.get(f"/contacts/{maria['id']}/timeline") == [created]

    updated = api.patch(
        f"/activities/{created['id']}",
        type="call",
        description="Call: prefers calls after 3 PM",
        occurred_at="2026-12-10T17:30:00Z",
        follow_up_date=days(3),
    )
    assert (updated["type"], updated["description"], updated["occurred_at"], updated["follow_up_date"]) == (
        "call",
        "Call: prefers calls after 3 PM",
        "2026-12-10T17:30:00Z",
        days(3),
    )
    assert updated["at"] == updated["occurred_at"]

    api.delete(f"/activities/{created['id']}")
    assert api.get(f"/contacts/{maria['id']}/timeline") == []


def test_b18_a_missing_activity_gets_404(api: Api):
    """Spec 4.3."""
    assert api.client.patch("/api/activities/999", json={"description": "X"}).status_code == 404
    assert api.client.delete("/api/activities/999").status_code == 404


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({"description": ""}, "description"),
        ({"description": "   "}, "description"),
        ({}, "description"),
        ({"description": "Called", "type": "meeting"}, "type"),
        ({"description": "Called", "occurred_at": "2026-12-10T17:30:00"}, "occurred_at"),
        ({"description": "Called", "follow_up_date": "next week"}, "follow_up_date"),
    ],
)
def test_b19_invalid_activities_get_422_naming_the_field(api: Api, body, field):
    """ACT-1: a description is required, and times need a time zone."""
    maria = api.contact()
    response = api.client.post("/api/activities", json={"contact_id": maria["id"]} | body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


@pytest.mark.parametrize("field", ["contact_id", "deal_id"])
def test_b19_an_activity_on_an_unknown_record_gets_422(api: Api, field):
    """Spec 4.3."""
    response = api.client.post("/api/activities", json={"description": "Called", field: 999})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


def test_b23_deleting_an_activity_deletes_only_that_activity(api: Api):
    """DEL-1."""
    deal = api.deal()
    first = api.activity("First", deal_id=deal["id"])
    second = api.activity("Second", deal_id=deal["id"])

    api.delete(f"/activities/{first['id']}")

    assert [e["id"] for e in api.get(f"/deals/{deal['id']}/timeline")] == [second["id"]]
    assert api.get(f"/deals/{deal['id']}")["name"] == "Website redesign"


def test_b25_a_follow_up_can_be_marked_done_and_undone(api: Api):
    """ACT-3: and leaves the dashboard while done."""
    deal = api.deal()
    follow_up = api.activity("Send the contract draft", deal_id=deal["id"], type="email", follow_up_date=days(6))

    def on_dashboard() -> list[int]:
        return [f["activity_id"] for f in api.get("/dashboard")["follow_ups"]]

    assert on_dashboard() == [follow_up["id"]]
    assert api.patch(f"/activities/{follow_up['id']}", follow_up_done=True)["follow_up_done"] is True
    assert on_dashboard() == []
    assert api.patch(f"/activities/{follow_up['id']}", follow_up_done=False)["follow_up_done"] is False
    assert on_dashboard() == [follow_up["id"]]


@pytest.mark.parametrize(("follow_up_date", "overdue"), [(days(-1), True), (days(0), False), (days(1), False), (None, False)])
def test_b44_a_follow_up_is_overdue_from_the_day_after_its_date(api: Api, follow_up_date, overdue):
    """ACT-4: in every timeline."""
    deal = api.deal()
    api.activity("Send the contract draft", deal_id=deal["id"], follow_up_date=follow_up_date)
    [entry] = api.get(f"/deals/{deal['id']}/timeline")
    assert entry["overdue"] is overdue


def test_b44_a_follow_up_marked_done_is_no_longer_overdue(api: Api):
    """ACT-4: and unticking Done makes it overdue again."""
    follow_up = api.activity("Send the contract draft", deal_id=api.deal()["id"], follow_up_date=days(-5))
    assert follow_up["overdue"] is True
    assert api.patch(f"/activities/{follow_up['id']}", follow_up_done=True)["overdue"] is False
    assert api.patch(f"/activities/{follow_up['id']}", follow_up_done=False)["overdue"] is True
