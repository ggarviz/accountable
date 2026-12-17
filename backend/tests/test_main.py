"""B-49: the names the backend answers to."""

import pytest
from fastapi.testclient import TestClient


@pytest.mark.parametrize("host", ["127.0.0.1:8000", "localhost:8000", "localhost"])
def test_b49_this_computers_own_names_are_answered(client: TestClient, host: str):
    """RUN-6."""
    assert client.get("/api/organizations", headers={"Host": host}).status_code == 200


@pytest.mark.parametrize("host", ["evil.example", "evil.example:8000", "localhost.evil.example", "127.0.0.1.evil.example"])
def test_b49_any_other_name_is_refused(client: TestClient, host: str):
    """RUN-6: a website can point its own name at this computer, and would then read the data as its own."""
    assert client.get("/api/organizations", headers={"Host": host}).status_code == 400
    assert client.post("/api/organizations", json={"name": "Planted"}, headers={"Host": host}).status_code == 400
    assert client.get("/api/organizations").json() == []
