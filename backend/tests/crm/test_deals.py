"""B-18, B-19 and B-22 to B-24 for deals."""

import pytest

from backend.tests.helpers import Api, days


def test_b18_a_deal_can_be_created_read_updated_and_deleted(api: Api):
    """Spec 4.3: each deal includes its linked names, expected revenue, late flag and place."""
    org = api.org()
    maria = api.contact("Maria", last_name="Chen", organization_id=org["id"])
    created = api.deal(organization_id=org["id"], main_contact_id=maria["id"], value_cents=3_600_000, close_date=days(7))

    assert created == api.get(f"/deals/{created['id']}") | {"promoted_contact": None}
    assert {key: created[key] for key in ("organization_name", "main_contact_name", "stage", "expected_cents")} == {
        "organization_name": "Brightline Logistics",
        "main_contact_name": "Maria Chen",
        "stage": "new",
        "expected_cents": 360_000,
    }
    assert (created["late"], created["days_late"], created["position"]) == (False, 0, 0)

    updated = api.patch(f"/deals/{created['id']}", value_cents=4_000_000, organization_id=None, main_contact_id=None)
    assert (updated["value_cents"], updated["organization_name"], updated["main_contact_name"]) == (4_000_000, None, None)
    assert updated["name"] == "Website redesign"

    api.delete(f"/deals/{created['id']}")
    assert api.get("/deals") == []


@pytest.mark.parametrize("method", ["get", "patch", "delete"])
def test_b18_a_missing_deal_gets_404(api: Api, method):
    """Spec 4.3."""
    response = api.client.request(method, "/api/deals/999", json={"name": "X"} if method == "patch" else None)
    assert response.status_code == 404
    assert api.client.get("/api/deals/999/delete-impact").status_code == 404
    assert api.client.get("/api/deals/999/timeline").status_code == 404


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": "  "}, "name"),
        ({"value_cents": -1}, "value_cents"),
        ({"value_cents": None}, "value_cents"),
        ({"probability": 101}, "probability"),
        ({"probability": -5}, "probability"),
        ({"close_date": None}, "close_date"),
        ({"close_date": "15/12/2026"}, "close_date"),
        ({"stage": "closed"}, "stage"),
        ({"organization_id": 999}, "organization_id"),
        ({"main_contact_id": 999}, "main_contact_id"),
    ],
)
def test_b19_invalid_deals_get_422_naming_the_field(api: Api, change, field):
    """DEAL-1: when created and when updated."""
    deal = api.deal()
    body = {"name": "Website redesign", "value_cents": 100, "close_date": days(30)} | change
    created = api.client.post("/api/deals", json={k: v for k, v in body.items() if v is not None})
    updated = api.client.patch(f"/api/deals/{deal['id']}", json=change)

    if None not in change.values():
        assert created.status_code == 422
        assert created.json()["detail"][0]["loc"] == ["body", field]
    assert updated.status_code == 422
    assert updated.json()["detail"][0]["loc"] == ["body", field]


@pytest.mark.parametrize("missing", ["name", "value_cents", "close_date"])
def test_b19_a_deal_needs_a_name_a_value_and_a_close_date(api: Api, missing):
    """DEAL-1."""
    body = {"name": "Website redesign", "value_cents": 100, "close_date": days(30)}
    del body[missing]
    response = api.client.post("/api/deals", json=body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", missing]


def test_b22_a_deal_is_late_when_open_and_past_its_close_date(api: Api):
    """DEAL-4: not on its close date, and never when Won or Lost."""
    cases = {
        "Late open": ("proposal", days(-5)),
        "Due today": ("negotiation", days(0)),
        "Due later": ("new", days(10)),
        "Won earlier": ("won", days(-30)),
        "Lost earlier": ("lost", days(-30)),
    }
    for name, (stage, close_date) in cases.items():
        api.deal(name=name, stage=stage, close_date=close_date)

    late = {d["name"]: (d["late"], d["days_late"]) for d in api.get("/deals")}

    assert late == {
        "Late open": (True, 5),
        "Due today": (False, 0),
        "Due later": (False, 0),
        "Won earlier": (False, 0),
        "Lost earlier": (False, 0),
    }


def test_b23_deleting_a_deal_deletes_its_activities_and_stage_changes(api: Api):
    """DEL-4: the contact and their own activities stay."""
    maria = api.contact("Maria", last_name="Chen")
    deal = api.deal(main_contact_id=maria["id"])
    api.activity(deal_id=deal["id"])
    api.move(deal["id"], "proposal")
    kept = api.activity("Logged on Maria", contact_id=maria["id"])

    api.delete(f"/deals/{deal['id']}")

    assert api.client.get(f"/api/deals/{deal['id']}/timeline").status_code == 404
    assert [e["id"] for e in api.get(f"/contacts/{maria['id']}/timeline")] == [kept["id"]]
    assert api.get(f"/contacts/{maria['id']}")["deals"] == []


def test_b24_the_delete_impact_counts_activities_and_stage_changes(api: Api):
    """DEL-1: "Its 2 activities and its stage history will be deleted." """
    deal = api.deal()
    for _ in range(2):
        api.activity(deal_id=deal["id"])
    api.move(deal["id"], "qualified")
    api.move(deal["id"], "won")

    assert api.get(f"/deals/{deal['id']}/delete-impact") == {"activity_count": 2, "stage_change_count": 2}
