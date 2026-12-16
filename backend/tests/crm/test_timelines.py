"""B-26 to B-29: the three timelines (ACT-5)."""

from backend.tests.helpers import Api


def entry_keys(entries: list[dict]) -> list[tuple[str, int]]:
    return [(e["kind"], e["id"]) for e in entries]


def test_b26_a_deals_timeline_has_its_activities_and_stage_changes_newest_first(api: Api):
    """ACT-5."""
    deal = api.deal()
    other = api.deal(name="Other deal")
    old_call = api.activity("Old call", deal_id=deal["id"], type="call", occurred_at="2026-11-02T17:00:00Z")
    note = api.activity("Recent note", deal_id=deal["id"], occurred_at="2026-12-13T17:00:00Z")
    api.activity("On another deal", deal_id=other["id"])
    moved = api.move(deal["id"], "proposal")["deal"]
    future = api.activity("Planned call", deal_id=deal["id"], type="call", occurred_at="2027-01-05T17:00:00Z")

    timeline = api.get(f"/deals/{deal['id']}/timeline")

    assert [e["kind"] for e in timeline] == ["activity", "stage_change", "activity", "activity"]
    assert [e["id"] for e in timeline if e["kind"] == "activity"] == [future["id"], note["id"], old_call["id"]]
    change = timeline[1]
    assert (change["from_stage"], change["to_stage"], change["deal_id"]) == ("new", "proposal", moved["id"])
    assert [e["at"] for e in timeline] == sorted((e["at"] for e in timeline), reverse=True)


def test_b27_a_contacts_timeline_has_theirs_and_their_deals_activities(api: Api):
    """ACT-5: changing a deal's main contact moves its activities to the new contact's timeline."""
    maria = api.contact("Maria", last_name="Chen")
    kevin = api.contact("Kevin", last_name="Walsh")
    deal = api.deal(main_contact_id=maria["id"])
    on_maria = api.activity("Prefers calls", contact_id=maria["id"], occurred_at="2026-12-01T17:00:00Z")
    on_deal = api.activity("Sent the quote", deal_id=deal["id"], type="email", occurred_at="2026-12-02T17:00:00Z")
    on_kevin = api.activity("Met Kevin", contact_id=kevin["id"], occurred_at="2026-12-03T17:00:00Z")
    api.move(deal["id"], "qualified")

    assert entry_keys(api.get(f"/contacts/{maria['id']}/timeline")) == [
        ("activity", on_deal["id"]),
        ("activity", on_maria["id"]),
    ]

    api.patch(f"/deals/{deal['id']}", main_contact_id=kevin["id"])

    assert entry_keys(api.get(f"/contacts/{maria['id']}/timeline")) == [("activity", on_maria["id"])]
    assert entry_keys(api.get(f"/contacts/{kevin['id']}/timeline")) == [
        ("activity", on_kevin["id"]),
        ("activity", on_deal["id"]),
    ]


def test_b28_an_organizations_timeline_brings_its_contacts_and_deals_together_each_once(api: Api):
    """ACT-5: an activity on a deal of the organization whose main contact also works there shows once."""
    org = api.org()
    other_org = api.org("Kestrel Analytics")
    maria = api.contact("Maria", last_name="Chen", organization_id=org["id"])
    david = api.contact("David", last_name="Okafor", organization_id=other_org["id"])
    own_deal = api.deal(name="Own deal", organization_id=org["id"], main_contact_id=maria["id"])
    marias_other_deal = api.deal(name="Maria's other deal", main_contact_id=maria["id"])
    unrelated = api.deal(name="Unrelated", organization_id=other_org["id"], main_contact_id=david["id"])

    expected = [
        api.activity("On Maria", contact_id=maria["id"], occurred_at="2026-12-01T17:00:00Z"),
        api.activity("On the org's deal", deal_id=own_deal["id"], occurred_at="2026-12-02T17:00:00Z"),
        api.activity("On Maria's other deal", deal_id=marias_other_deal["id"], occurred_at="2026-12-03T17:00:00Z"),
    ]
    api.activity("On David", contact_id=david["id"])
    api.activity("On the unrelated deal", deal_id=unrelated["id"])
    own_change = api.move(own_deal["id"], "proposal")
    api.move(unrelated["id"], "proposal")
    api.move(marias_other_deal["id"], "proposal")

    timeline = api.get(f"/organizations/{org['id']}/timeline")

    activities = [e["id"] for e in timeline if e["kind"] == "activity"]
    assert activities == [e["id"] for e in reversed(expected)]
    changes = [e for e in timeline if e["kind"] == "stage_change"]
    assert [c["deal_id"] for c in changes] == [own_change["deal"]["id"]]
    assert len(set(entry_keys(timeline))) == len(timeline)


def test_b29_each_entry_names_the_record_it_belongs_to(api: Api):
    """ACT-5: "on Website redesign", "with Maria Chen"."""
    org = api.org()
    maria = api.contact("Maria", last_name="Chen", organization_id=org["id"])
    rosa = api.contact("Rosa", organization_id=org["id"])
    deal = api.deal(organization_id=org["id"], main_contact_id=maria["id"])
    api.activity("On Maria", contact_id=maria["id"])
    api.activity("On Rosa", contact_id=rosa["id"])
    api.activity("On the deal", deal_id=deal["id"])
    api.move(deal["id"], "qualified")

    related = {
        (e.get("description") or e["to_stage"]): e["related"] for e in api.get(f"/organizations/{org['id']}/timeline")
    }

    assert related == {
        "On Maria": {"type": "contact", "id": maria["id"], "name": "Maria Chen"},
        "On Rosa": {"type": "contact", "id": rosa["id"], "name": "Rosa"},
        "On the deal": {"type": "deal", "id": deal["id"], "name": "Website redesign"},
        "qualified": {"type": "deal", "id": deal["id"], "name": "Website redesign"},
    }
