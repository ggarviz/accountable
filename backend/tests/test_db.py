"""B-3: changes are saved in the database file."""

from fastapi.testclient import TestClient

from backend.main import create_app


def test_b03_changes_are_still_there_in_a_new_app_on_the_same_file(client: TestClient):
    """RUN-4: a change made through one app is there after a restart."""
    created = client.post("/api/organizations", json={"name": "Kestrel Analytics"}).json()
    client.patch(f"/api/organizations/{created['id']}", json={"industry": "Data analytics"})

    with TestClient(create_app()) as restarted:
        organizations = restarted.get("/api/organizations").json()

    assert [(o["name"], o["industry"]) for o in organizations] == [("Kestrel Analytics", "Data analytics")]
