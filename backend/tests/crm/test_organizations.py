"""B-18 to B-21 and B-24 for organizations."""

import pytest

from backend.tests.helpers import Api


def test_b18_an_organization_can_be_created_read_updated_and_deleted(api: Api):
    """Spec 4.3."""
    created = api.org("Kestrel Analytics", industry="Data analytics", notes="Buys training every year.")
    assert created["name"] == "Kestrel Analytics"

    read = api.get(f"/organizations/{created['id']}")
    assert read["industry"] == "Data analytics"
    assert read["contacts"] == [] and read["deals"] == []

    updated = api.patch(f"/organizations/{created['id']}", industry="Consulting", notes=None)
    assert (updated["name"], updated["industry"], updated["notes"]) == ("Kestrel Analytics", "Consulting", None)
    assert [o["name"] for o in api.get("/organizations")] == ["Kestrel Analytics"]

    api.delete(f"/organizations/{created['id']}")
    assert api.get("/organizations") == []


@pytest.mark.parametrize("method", ["get", "patch", "delete"])
def test_b18_a_missing_organization_gets_404(api: Api, method):
    """Spec 4.3."""
    response = api.client.request(method, "/api/organizations/999", json={"name": "X"} if method == "patch" else None)
    assert response.status_code == 404
    assert api.client.get("/api/organizations/999/delete-impact").status_code == 404
    assert api.client.get("/api/organizations/999/timeline").status_code == 404


@pytest.mark.parametrize("name", ["", "   "])
def test_b19_a_blank_name_gets_422(api: Api, name):
    """ORG-1."""
    org = api.org()
    created = api.client.post("/api/organizations", json={"name": name})
    updated = api.client.patch(f"/api/organizations/{org['id']}", json={"name": name})
    nulled = api.client.patch(f"/api/organizations/{org['id']}", json={"name": None})

    for response in (created, updated, nulled):
        assert response.status_code == 422
        assert response.json()["detail"][0]["loc"] == ["body", "name"]


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("brightline.example", "https://brightline.example"),
        ("  www.brightline.example/about ", "https://www.brightline.example/about"),
        ("https://brightline.example", "https://brightline.example"),
        ("http://brightline.example", "http://brightline.example"),
        ("", None),
    ],
)
def test_b20_a_website_without_https_gets_it(api: Api, typed, saved):
    """ORG-4: when created and when updated."""
    created = api.org(website=typed)
    assert created["website"] == saved
    assert api.patch(f"/organizations/{created['id']}", website=typed)["website"] == saved


def test_b21_the_list_counts_contacts_open_deals_and_open_value(api: Api):
    """ORG-2: closed deals don't count as open."""
    org = api.org()
    other = api.org("Kestrel Analytics")
    for name in ("Maria", "Kevin"):
        api.contact(name, organization_id=org["id"])
    api.contact("David", organization_id=other["id"])
    api.deal(name="Open new", organization_id=org["id"], value_cents=1_800_000)
    api.deal(name="Open proposal", organization_id=org["id"], value_cents=3_600_000, stage="proposal")
    api.deal(name="Won", organization_id=org["id"], value_cents=5_000_000, stage="won")
    api.deal(name="Lost", organization_id=org["id"], value_cents=7_000_000, stage="lost")

    counts = {o["name"]: (o["contact_count"], o["open_deal_count"], o["open_value_cents"]) for o in api.get("/organizations")}

    assert counts == {"Brightline Logistics": (2, 2, 5_400_000), "Kestrel Analytics": (1, 0, 0)}
    detail = api.get(f"/organizations/{org['id']}")
    assert sorted(c["name"] for c in detail["contacts"]) == ["Kevin", "Maria"]
    assert sorted(d["name"] for d in detail["deals"]) == ["Lost", "Open new", "Open proposal", "Won"]


def test_b24_the_delete_impact_counts_contacts_and_deals(api: Api):
    """DEL-1: "Its 2 contacts and 3 deals will stay, with no organization." """
    org = api.org()
    for name in ("Maria", "Kevin"):
        api.contact(name, organization_id=org["id"])
    for stage in ("new", "won", "lost"):
        api.deal(name=stage, stage=stage, organization_id=org["id"])
    api.deal(name="Elsewhere")

    assert api.get(f"/organizations/{org['id']}/delete-impact") == {"contact_count": 2, "deal_count": 3}
