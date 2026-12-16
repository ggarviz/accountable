"""B-18, B-19, B-21, B-23 and B-24 for contacts."""

import pytest

from backend.tests.helpers import Api


def test_b18_a_contact_can_be_created_read_updated_and_deleted(api: Api):
    """Spec 4.3: one contact includes their organization and deals."""
    org = api.org()
    created = api.contact(
        "Maria",
        last_name="Chen",
        email="maria.chen@brightline.example",
        phone="(415) 555-0100",
        job_title="Operations Director",
        organization_id=org["id"],
    )
    assert created["status"] == "lead"
    assert created["organization_name"] == "Brightline Logistics"
    deal = api.deal(main_contact_id=created["id"])

    read = api.get(f"/contacts/{created['id']}")
    assert read["organization"] == {
        "id": org["id"],
        "name": "Brightline Logistics",
        "website": None,
        "industry": None,
    }
    assert [d["id"] for d in read["deals"]] == [deal["id"]]

    updated = api.patch(f"/contacts/{created['id']}", status="qualified", organization_id=None, phone=None)
    assert (updated["status"], updated["organization_id"], updated["phone"]) == ("qualified", None, None)
    assert updated["email"] == "maria.chen@brightline.example"

    api.delete(f"/contacts/{created['id']}")
    assert api.get("/contacts") == []


@pytest.mark.parametrize("method", ["get", "patch", "delete"])
def test_b18_a_missing_contact_gets_404(api: Api, method):
    """Spec 4.3."""
    response = api.client.request(method, "/api/contacts/999", json={"status": "lead"} if method == "patch" else None)
    assert response.status_code == 404
    assert api.client.get("/api/contacts/999/delete-impact").status_code == 404
    assert api.client.get("/api/contacts/999/timeline").status_code == 404


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({"first_name": " "}, "first_name"),
        ({"first_name": "Maria", "email": "maria"}, "email"),
        ({"first_name": "Maria", "email": "maria@brightline"}, "email"),
        ({"first_name": "Maria", "email": "maria chen@brightline.example"}, "email"),
        ({"first_name": "Maria", "organization_id": 999}, "organization_id"),
        ({"first_name": "Maria", "status": "prospect"}, "status"),
    ],
)
def test_b19_invalid_contacts_get_422_naming_the_field(api: Api, body, field):
    """CON-1, CON-5."""
    response = api.client.post("/api/contacts", json=body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


def test_b19_an_email_is_optional_and_a_phone_is_free_text(api: Api):
    """CON-5."""
    contact = api.contact(email="", phone="ext. 42, ask for Maria")
    assert (contact["email"], contact["phone"]) == (None, "ext. 42, ask for Maria")
    bad = api.client.patch(f"/api/contacts/{contact['id']}", json={"email": "not an email"})
    assert bad.status_code == 422


def test_b21_a_contacts_name_joins_first_and_last_or_is_the_first_alone(api: Api):
    """CON-2: also in a deal's main contact name."""
    maria = api.contact(" Maria ", last_name=" Chen ")
    rosa = api.contact("Rosa", last_name="  ")
    deal = api.deal(main_contact_id=maria["id"])

    assert (maria["name"], maria["first_name"], maria["last_name"]) == ("Maria Chen", "Maria", "Chen")
    assert (rosa["name"], rosa["last_name"]) == ("Rosa", None)
    assert deal["main_contact_name"] == "Maria Chen"
    assert sorted(c["name"] for c in api.get("/contacts")) == ["Maria Chen", "Rosa"]


def test_b23_deleting_a_contact_keeps_their_deals_and_deletes_their_activities(api: Api):
    """DEL-3."""
    maria = api.contact("Maria", last_name="Chen")
    other = api.contact("Kevin")
    deal = api.deal(main_contact_id=maria["id"])
    api.activity(contact_id=maria["id"])
    kept_on_deal = api.activity("Logged on the deal", deal_id=deal["id"])
    kept_on_other = api.activity("Logged on Kevin", contact_id=other["id"])

    api.delete(f"/contacts/{maria['id']}")

    assert api.get(f"/deals/{deal['id']}")["main_contact_id"] is None
    assert [e["id"] for e in api.get(f"/deals/{deal['id']}/timeline")] == [kept_on_deal["id"]]
    assert [e["id"] for e in api.get(f"/contacts/{other['id']}/timeline")] == [kept_on_other["id"]]


def test_b24_the_delete_impact_counts_their_deals_and_activities(api: Api):
    """DEL-1: "The 2 deals with Maria Chen as main contact will stay ... The 3 activities ... will be deleted." """
    maria = api.contact("Maria", last_name="Chen")
    deals = [api.deal(name=name, main_contact_id=maria["id"]) for name in ("One", "Two")]
    for _ in range(3):
        api.activity(contact_id=maria["id"])
    api.activity(deal_id=deals[0]["id"])

    assert api.get(f"/contacts/{maria['id']}/delete-impact") == {"deal_count": 2, "activity_count": 3}
