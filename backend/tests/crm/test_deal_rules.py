"""B-4 to B-12: the deal rules, RULE-1 to RULE-8, however the deal changes."""

import pytest

from backend.crm.deal_rules import expected_cents
from backend.tests.helpers import TODAY, Api, days, local_date


def stage_changes(api: Api, deal_id: int) -> list[tuple[str, str]]:
    """The deal's stage changes, oldest first."""
    entries = api.get(f"/deals/{deal_id}/timeline")
    return [(e["from_stage"], e["to_stage"]) for e in reversed(entries) if e["kind"] == "stage_change"]


@pytest.mark.parametrize(
    ("stage", "probability"),
    [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_b04_a_new_deal_takes_its_stages_probability(api: Api, stage, probability):
    """RULE-1."""
    assert api.deal(stage=stage)["probability"] == probability


def test_b04_a_probability_given_with_a_new_deal_is_kept(api: Api):
    """RULE-1."""
    assert api.deal(stage="proposal", probability=65)["probability"] == 65


def test_b05_a_stage_change_takes_the_new_stages_probability(api: Api):
    """RULE-2."""
    deal = api.deal()
    assert api.patch(f"/deals/{deal['id']}", stage="proposal")["probability"] == 50


def test_b05_a_probability_sent_with_the_stage_change_is_kept(api: Api):
    """RULE-2."""
    deal = api.deal()
    assert api.patch(f"/deals/{deal['id']}", stage="proposal", probability=40)["probability"] == 40


def test_b05_a_probability_set_by_hand_stays_until_the_stage_changes(api: Api):
    """RULE-2."""
    deal = api.deal()
    api.patch(f"/deals/{deal['id']}", probability=33)

    assert api.patch(f"/deals/{deal['id']}", name="Website and portal", value_cents=10)["probability"] == 33
    assert api.patch(f"/deals/{deal['id']}", stage="qualified")["probability"] == 25


def test_b06_each_stage_change_adds_one_with_from_to_and_time(api: Api):
    """RULE-3."""
    deal = api.deal()
    api.patch(f"/deals/{deal['id']}", stage="qualified")
    api.move(deal["id"], "negotiation")

    entries = [e for e in api.get(f"/deals/{deal['id']}/timeline") if e["kind"] == "stage_change"]
    assert stage_changes(api, deal["id"]) == [("new", "qualified"), ("qualified", "negotiation")]
    assert all(local_date(e["at"]) == TODAY for e in entries)
    assert all(e["related"] == {"type": "deal", "id": deal["id"], "name": "Website redesign"} for e in entries)


def test_b06_a_save_that_leaves_the_stage_alone_adds_none(api: Api):
    """RULE-3."""
    deal = api.deal(stage="proposal")
    api.patch(f"/deals/{deal['id']}", name="Website and portal", probability=60)
    api.patch(f"/deals/{deal['id']}", stage="proposal")

    assert stage_changes(api, deal["id"]) == []


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_b07_moving_to_won_or_lost_sets_the_close_date_to_today(api: Api, stage):
    """RULE-4: through the form and on the board."""
    by_form = api.deal(name="By form", close_date=days(40))
    by_board = api.deal(name="By board", close_date=days(40))

    assert api.patch(f"/deals/{by_form['id']}", stage=stage)["close_date"] == days(0)
    assert api.move(by_board["id"], stage)["deal"]["close_date"] == days(0)


def test_b07_a_close_date_sent_with_the_move_to_won_is_kept(api: Api):
    """RULE-4: the date can be corrected in the same save, or afterwards."""
    deal = api.deal()
    assert api.patch(f"/deals/{deal['id']}", stage="won", close_date=days(-3))["close_date"] == days(-3)
    assert api.patch(f"/deals/{deal['id']}", close_date=days(-5))["close_date"] == days(-5)


def test_b08_reopening_uses_the_close_date_given(api: Api):
    """RULE-4, DEAL-7."""
    deal = api.deal(stage="lost", close_date=days(-10))
    reopened = api.patch(f"/deals/{deal['id']}", stage="proposal", close_date=days(45))
    assert reopened["close_date"] == days(45)


def test_b08_reopening_without_a_close_date_closes_30_days_from_today(api: Api):
    """RULE-4, DEAL-7: through the form and on the board."""
    by_form = api.deal(name="By form", stage="won", close_date=days(-10))
    by_board = api.deal(name="By board", stage="lost", close_date=days(-10))

    assert api.patch(f"/deals/{by_form['id']}", stage="negotiation")["close_date"] == days(30)
    assert api.move(by_board["id"], "new")["deal"]["close_date"] == days(30)


def test_b08_a_move_between_open_stages_keeps_the_close_date(api: Api):
    """RULE-4 only changes the close date on closing and reopening."""
    deal = api.deal(close_date=days(12))
    assert api.patch(f"/deals/{deal['id']}", stage="qualified")["close_date"] == days(12)


def contact_status(api: Api, contact_id: int) -> str:
    return api.get(f"/contacts/{contact_id}")["status"]


def test_b09_winning_makes_the_main_contact_a_customer(api: Api):
    """RULE-5: through the form and on the board."""
    maria = api.contact("Maria", last_name="Chen")
    james = api.contact("James", last_name="Whitfield", status="qualified")
    by_form = api.deal(name="By form", main_contact_id=maria["id"], stage="negotiation")
    by_board = api.deal(name="By board", main_contact_id=james["id"])

    api.patch(f"/deals/{by_form['id']}", stage="won")
    api.move(by_board["id"], "won")

    assert contact_status(api, maria["id"]) == "customer"
    assert contact_status(api, james["id"]) == "customer"


def test_b09_a_won_deal_with_a_new_main_contact_makes_them_a_customer(api: Api):
    """RULE-5."""
    deal = api.deal(stage="won", close_date=days(-2))
    grace = api.contact("Grace", last_name="Kim")

    api.patch(f"/deals/{deal['id']}", main_contact_id=grace["id"])

    assert contact_status(api, grace["id"]) == "customer"


def test_b09_creating_a_deal_at_won_makes_the_main_contact_a_customer(api: Api):
    """RULE-5, plan choice 4: and adds no stage change."""
    hannah = api.contact("Hannah", last_name="Lee", status="qualified")
    deal = api.deal(stage="won", main_contact_id=hannah["id"], close_date=days(-1))

    assert contact_status(api, hannah["id"]) == "customer"
    assert stage_changes(api, deal["id"]) == []


def test_b45_saving_a_deal_names_the_contact_who_became_a_customer(api: Api):
    """RULE-5, FMT-4: creating a deal at Won, moving it there with the form, and a new main contact on a won deal."""
    maria = api.contact("Maria", last_name="Chen")
    rosa = api.contact("Rosa", status="qualified")
    grace = api.contact("Grace", last_name="Kim")

    created = api.deal(stage="won", main_contact_id=maria["id"])
    assert created["promoted_contact"] == {"id": maria["id"], "name": "Maria Chen"}

    # Already a customer, so another win changes nothing.
    assert api.deal(stage="won", main_contact_id=maria["id"])["promoted_contact"] is None

    open_deal = api.deal(main_contact_id=rosa["id"])
    assert (open_deal["promoted_contact"], open_deal["main_contact_is_customer"]) == (None, False)
    won = api.patch(f"/deals/{open_deal['id']}", stage="won")
    assert won["promoted_contact"] == {"id": rosa["id"], "name": "Rosa"}
    assert won["main_contact_is_customer"] is True
    assert api.deal()["main_contact_is_customer"] is None
    assert api.patch(f"/deals/{open_deal['id']}", name="Renamed")["promoted_contact"] is None
    with_grace = api.patch(f"/deals/{open_deal['id']}", main_contact_id=grace["id"])
    assert with_grace["promoted_contact"] == {"id": grace["id"], "name": "Grace Kim"}


def test_b09_losing_promotes_nobody_and_nothing_lowers_a_status(api: Api):
    """RULE-5."""
    lead = api.contact("Priya", last_name="Raman")
    customer = api.contact("Elena", last_name="Rossi", status="customer")
    lost = api.deal(name="Lost one", main_contact_id=lead["id"])
    reopened = api.deal(name="Reopened", main_contact_id=customer["id"], stage="won", close_date=days(-5))

    api.move(lost["id"], "lost")
    api.patch(f"/deals/{reopened['id']}", stage="lost")
    api.move(reopened["id"], "proposal")

    assert contact_status(api, lead["id"]) == "lead"
    assert contact_status(api, customer["id"]) == "customer"


@pytest.mark.parametrize(
    ("value_cents", "probability", "expected"),
    [(1, 50, 1), (333, 25, 83), (1, 49, 0), (3_600_000, 50, 1_800_000), (5_450_000, 75, 4_087_500), (999, 100, 999)],
)
def test_b10_expected_revenue_rounds_half_up_to_the_cent(value_cents, probability, expected):
    """RULE-6: $0.01 at 50% is $0.01, and $3.33 at 25% is $0.83."""
    assert expected_cents(value_cents, probability) == expected


def test_b10_deals_carry_their_expected_revenue(api: Api):
    """RULE-6."""
    assert api.deal(value_cents=333, probability=25)["expected_cents"] == 83
    assert api.deal(value_cents=1, stage="proposal")["expected_cents"] == 1


def test_b11_the_furthest_stage(api: Api):
    """RULE-7."""
    deal = api.deal()
    assert deal["furthest_stage"] == "new"
    api.move(deal["id"], "proposal")
    assert api.move(deal["id"], "qualified")["deal"]["furthest_stage"] == "proposal"
    assert api.patch(f"/deals/{deal['id']}", stage="lost")["furthest_stage"] == "proposal"
    assert api.move(deal["id"], "won")["deal"]["furthest_stage"] == "won"
    assert api.move(deal["id"], "new")["deal"]["furthest_stage"] == "won"


def test_b11_a_deal_created_at_lost_has_new_and_one_created_later_has_its_stage(api: Api):
    """RULE-7, plan choice 4."""
    assert api.deal(stage="lost", close_date=days(-1))["furthest_stage"] == "new"
    assert api.deal(stage="negotiation")["furthest_stage"] == "negotiation"


def test_b12_new_deals_and_stage_changes_through_the_form_go_to_the_top(api: Api):
    """RULE-8: places stay 0 to n - 1 in every column."""
    first = api.deal(name="First")
    api.deal(name="Second")
    api.deal(name="Third")
    assert api.column("new") == ["Third", "Second", "First"]

    api.deal(name="Waiting", stage="proposal")
    api.patch(f"/deals/{first['id']}", stage="proposal")
    assert api.column("proposal") == ["First", "Waiting"]
    assert api.column("new") == ["Third", "Second"]


def test_b12_deleting_a_deal_closes_the_gap_in_its_column(api: Api):
    """RULE-8."""
    api.deal(name="First")
    middle = api.deal(name="Second")
    api.deal(name="Third")

    api.delete(f"/deals/{middle['id']}")

    assert api.column("new") == ["Third", "First"]
