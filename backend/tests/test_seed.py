"""B-42, B-43 and B-48: filling a new database on start-up, the seed command, and either one cut short."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import db, main, seed
from backend.crm.tables import organizations
from backend.tests.helpers import app_client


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
        with app_client() as client:
            assert len(client.get("/api/organizations").json()) == 12

    assert organization_names(nested)[0] == "Brightline Logistics"


def test_b42_an_existing_database_is_left_as_it_is(client: TestClient, db_path: Path):
    """RUN-2."""
    client.post("/api/organizations", json={"name": "Our own customer"})

    with app_client() as restarted:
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


def test_b48_a_seed_cut_short_changes_nothing_and_the_next_one_keeps_the_copy(
    client: TestClient, db_path: Path, monkeypatch: pytest.MonkeyPatch
):
    """RUN-3: the data from before is in use until the sample data has all been loaded."""
    client.post("/api/organizations", json={"name": "Our own customer"})
    load_sample_data = seed.load_sample_data
    seen_meanwhile = []

    def cut_short(*args) -> None:
        load_sample_data(*args)
        seen_meanwhile.extend(o["name"] for o in client.get("/api/organizations").json())
        raise KeyboardInterrupt

    with monkeypatch.context() as patch:
        patch.setattr(seed, "load_sample_data", cut_short)
        with pytest.raises(KeyboardInterrupt):
            seed.reseed(db_path)

    assert seen_meanwhile == ["Our own customer"]
    assert organization_names(db_path) == ["Our own customer"]

    backup = seed.reseed(db_path)
    assert organization_names(backup) == ["Our own customer"]
    assert len(organization_names(db_path)) == 12


def test_b48_a_first_start_cut_short_fills_the_database_the_next_time(db_path: Path, monkeypatch: pytest.MonkeyPatch):
    """RUN-2. A seed then has nothing to copy, so it leaves an earlier copy alone."""
    backup = seed.backup_path(db_path)
    backup.write_text("an earlier copy")

    def cut_short(*_args) -> None:
        raise RuntimeError("cut short")

    with monkeypatch.context() as patch:
        patch.setattr(main, "load_sample_data", cut_short)
        patch.setattr(seed, "load_sample_data", cut_short)
        with pytest.raises(RuntimeError, match="cut short"), app_client():
            pass
        with pytest.raises(RuntimeError, match="cut short"):
            seed.reseed(db_path)
    assert backup.read_text() == "an earlier copy"

    with app_client() as client:
        assert len(client.get("/api/organizations").json()) == 12
