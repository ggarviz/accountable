"""Fixtures for the backend tests: a database file of their own, today fixed at 2026-12-15, and a client.

No test touches data/accountable.db.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend import db
from backend.tests.helpers import TODAY, Api, app_client


@pytest.fixture
def db_path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A database file of the test's own, with today fixed."""
    path = tmp_path / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    return path


@pytest.fixture
def client(db_path: Path):
    """A client on an empty database. Its tables exist before start-up, so no sample data is loaded."""
    engine = db.make_engine(db_path)
    with db.setup_transaction(engine) as conn:
        db.create_tables(conn)
    engine.dispose()
    with app_client() as client:
        yield client


@pytest.fixture
def api(client: TestClient) -> Api:
    return Api(client)
