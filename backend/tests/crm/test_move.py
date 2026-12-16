"""B-13 to B-17: moving a deal on the board (PIPE-2)."""

import pytest

from backend.tests.helpers import Api, days


@pytest.fixture
def board(api: Api) -> dict[str, dict]:
    """New: A, B, C, D from the top. Proposal: P, Q."""
    deals = {}
    for name in ["Q", "P"]:
        deals[name] = api.deal(name=name, stage="proposal")
    for name in ["D", "C", "B", "A"]:
        deals[name] = api.deal(name=name)
    assert api.column("new") == ["A", "B", "C", "D"]
    assert api.column("proposal") == ["P", "Q"]
    return deals


def test_b13_moving_within_a_column_puts_the_deal_at_that_place(api: Api, board):
    """PIPE-2: down, then up."""
    api.move(board["A"]["id"], "new", 2)
    assert api.column("new") == ["B", "C", "A", "D"]

    api.move(board["D"]["id"], "new", 0)
    assert api.column("new") == ["D", "B", "C", "A"]


def test_b14_moving_to_another_column_renumbers_both_and_applies_the_rules(api: Api, board):
    """PIPE-2, RULE-1 to RULE-5."""
    contact = api.contact("Maria", last_name="Chen")
    api.patch(f"/deals/{board['B']['id']}", main_contact_id=contact["id"], probability=15)

    moved = api.move(board["B"]["id"], "proposal", 1)["deal"]

    assert api.column("new") == ["A", "C", "D"]
    assert api.column("proposal") == ["P", "B", "Q"]
    assert moved["stage"] == "proposal"
    assert moved["probability"] == 50
    assert moved["furthest_stage"] == "proposal"
    timeline = api.get(f"/deals/{board['B']['id']}/timeline")
    assert [(e["from_stage"], e["to_stage"]) for e in timeline if e["kind"] == "stage_change"] == [("new", "proposal")]

    won = api.move(board["B"]["id"], "won", 0)
    assert won["deal"]["close_date"] == days(0)
    assert won["deal"]["probability"] == 100
    assert won["promoted_contact"] == {"id": contact["id"], "name": "Maria Chen"}
    assert api.column("won") == ["B"]
    assert api.column("proposal") == ["P", "Q"]


def test_b15_a_place_past_the_end_puts_the_deal_last(api: Api, board):
    """PIPE-2."""
    api.move(board["A"]["id"], "proposal", 99)
    assert api.column("proposal") == ["P", "Q", "A"]

    api.move(board["B"]["id"], "new", 99)
    assert api.column("new") == ["C", "D", "B"]


def test_b15_a_drop_on_its_own_place_changes_nothing(api: Api, board):
    """PIPE-2: no stage change, and the deal is saved as it was."""
    before = api.get(f"/deals/{board['C']['id']}")

    reply = api.move(board["C"]["id"], "new", 2)

    assert reply == {"deal": before, "promoted_contact": None}
    assert api.column("new") == ["A", "B", "C", "D"]
    assert api.get(f"/deals/{board['C']['id']}/timeline") == []


def test_b16_reopening_with_a_close_date_uses_it(api: Api):
    """DEAL-7: the close date sent with a reopen is the new expected close date."""
    deal = api.deal(stage="won", close_date=days(-20))

    reopened = api.move(deal["id"], "negotiation", 0, close_date=days(21))["deal"]

    assert reopened["close_date"] == days(21)
    assert reopened["probability"] == 75


def test_b16_the_reply_names_a_contact_who_became_a_customer(api: Api):
    """RULE-5: and names nobody when the contact already was one."""
    grace = api.contact("Grace", last_name="Kim")
    first = api.deal(name="First", main_contact_id=grace["id"], stage="negotiation")
    second = api.deal(name="Second", main_contact_id=grace["id"], stage="negotiation")

    assert api.move(first["id"], "won")["promoted_contact"] == {"id": grace["id"], "name": "Grace Kim"}
    assert api.move(second["id"], "won")["promoted_contact"] is None


def test_b17_an_unknown_stage_gets_422_and_an_unknown_deal_gets_404(api: Api):
    """Spec 4.3."""
    deal = api.deal()

    bad_stage = api.client.post(f"/api/deals/{deal['id']}/move", json={"stage": "closed", "index": 0})
    bad_index = api.client.post(f"/api/deals/{deal['id']}/move", json={"stage": "new", "index": -1})
    missing = api.client.post("/api/deals/999/move", json={"stage": "new", "index": 0})

    assert bad_stage.status_code == 422
    assert bad_stage.json()["detail"][0]["loc"] == ["body", "stage"]
    assert bad_index.status_code == 422
    assert missing.status_code == 404
