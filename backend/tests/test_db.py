"""B-3 and B-47: changes are saved in the database file, and one that can't be is never reported as saved."""

import sqlite3
from contextlib import closing
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import event

from backend.tests.helpers import app_client


def test_b03_changes_are_still_there_in_a_new_app_on_the_same_file(client: TestClient):
    """RUN-4: a change made through one app is there after a restart."""
    created = client.post("/api/organizations", json={"name": "Kestrel Analytics"}).json()
    client.patch(f"/api/organizations/{created['id']}", json={"industry": "Data analytics"})

    with app_client() as restarted:
        organizations = restarted.get("/api/organizations").json()

    assert [(o["name"], o["industry"]) for o in organizations] == [("Kestrel Analytics", "Data analytics")]


def test_b47_a_change_that_cant_be_saved_gets_an_error(client: TestClient, db_path: Path):
    """RUN-4: another program reads the file for longer than SQLite waits, so the commit fails."""
    address = f"/api/organizations/{client.post('/api/organizations', json={'name': 'Kestrel'}).json()['id']}"

    with app_client(raise_server_exceptions=False) as app, closing(sqlite3.connect(db_path)) as other:
        # SQLite waits 5 seconds by default.
        event.listen(app.app.state.engine, "begin", lambda conn: conn.exec_driver_sql("PRAGMA busy_timeout = 50"))
        other.execute("BEGIN")
        other.execute("SELECT * FROM organizations").fetchall()

        assert app.patch(address, json={"name": "Renamed"}).status_code == 500
        assert app.get(address).json()["name"] == "Kestrel"

        other.rollback()
        assert app.patch(address, json={"name": "Renamed"}).status_code == 200
        assert app.get(address).json()["name"] == "Renamed"
