"""B-42 and B-43: filling a new database on start-up, and the seed command."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import db, seed
from backend.crm.tables import organizations
from backend.main import create_app


def organization_names(path: Path) -> list[str]:
    engine = db.make_engine(path)
    with engine.connect() as conn:
        names = list(conn.scalars(select(organizations.c.name).order_by(organizations.c.id)))
    engine.dispose()
    return names


def test_b42_a_new_database_is_created_and_filled_on_start_up(db_path: Path):
    """RUN-2: the folder is made too."""
    nested = db_path.parent / "data" / "accountable.db"
    assert not nested.parent.exists()

    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("ACCOUNTABLE_DB", str(nested))
        with TestClient(create_app()) as client:
            assert len(client.get("/api/organizations").json()) == 12

    assert organization_names(nested)[0] == "Brightline Logistics"


def test_b42_an_existing_database_is_left_as_it_is(client: TestClient, db_path: Path):
    """RUN-2."""
    client.post("/api/organizations", json={"name": "Our own customer"})

    with TestClient(create_app()) as restarted:
        assert [o["name"] for o in restarted.get("/api/organizations").json()] == ["Our own customer"]


def test_b43_the_seed_backs_up_the_database_then_loads_the_sample_data(
    client: TestClient, db_path: Path, capsys: pytest.CaptureFixture[str]
):
    """RUN-3: the copy replaces an earlier one and holds the data from before."""
    client.post("/api/organizations", json={"name": "Our own customer"})
    backup = db_path.with_name("accountable.backup.db")
    backup.write_text("an earlier copy")

    seed.main()

    assert organization_names(backup) == ["Our own customer"]
    names = organization_names(db_path)
    assert len(names) == 12 and "Our own customer" not in names
    assert [o["name"] for o in client.get("/api/organizations").json()] == names
    output = capsys.readouterr().out
    assert str(backup) in output and str(db_path) in output


def test_b43_with_no_database_yet_the_seed_makes_one_and_no_copy(db_path: Path):
    """RUN-3: and makes its folder."""
    path = db_path.parent / "data" / "accountable.db"

    assert seed.reseed(path) is None
    assert len(organization_names(path)) == 12
    assert not seed.backup_path(path).exists()
