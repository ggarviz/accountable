"""B-1 and B-2: the tables' foreign keys and the activity check."""

from datetime import datetime, timezone

import pytest
from sqlalchemy import insert
from sqlalchemy.exc import IntegrityError

from backend import db
from backend.crm.tables import activities
from backend.tests.helpers import Api


def test_b01_deleting_an_organization_leaves_its_contacts_and_deals_with_none(api: Api):
    """DEL-2, spec 3: foreign keys are on, so ON DELETE SET NULL works."""
    org = api.org()
    contact = api.contact(organization_id=org["id"])
    deal = api.deal(organization_id=org["id"], main_contact_id=contact["id"])

    api.delete(f"/organizations/{org['id']}")

    assert api.get(f"/contacts/{contact['id']}")["organization_id"] is None
    kept = api.get(f"/deals/{deal['id']}")
    assert kept["organization_id"] is None
    assert kept["main_contact_id"] == contact["id"]


@pytest.mark.parametrize("both", [True, False], ids=["both", "neither"])
def test_b02_an_activity_needs_exactly_one_of_a_contact_and_a_deal(api: Api, db_path, both):
    """Spec 3: the table refuses an activity with both or neither, and so does the API."""
    contact = api.contact()
    deal = api.deal()
    targets = {"contact_id": contact["id"], "deal_id": deal["id"]} if both else {}
    moment = datetime(2026, 12, 15, 18, 0, tzinfo=timezone.utc)

    engine = db.make_engine(db_path)
    try:
        with pytest.raises(IntegrityError), engine.begin() as conn:
            conn.execute(
                insert(activities).values(
                    type="note",
                    description="Both or neither",
                    occurred_at=moment,
                    created_at=moment,
                    updated_at=moment,
                    **targets,
                )
            )
    finally:
        engine.dispose()

    response = api.client.post("/api/activities", json={"description": "Both or neither", **targets})
    assert response.status_code == 422
