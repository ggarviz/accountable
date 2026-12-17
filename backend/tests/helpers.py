"""Helpers for the backend tests: the tests' today, dates around it, and calls to the API."""

from datetime import date, datetime, timedelta
from typing import Any

from fastapi.testclient import TestClient

from backend.main import create_app

TODAY = date(2026, 12, 15)


def days(n: int) -> str:
    """The date `n` days from the tests' today, as the API writes it."""
    return (TODAY + timedelta(days=n)).isoformat()


def local_date(moment: str) -> date:
    """The local date of a time the API returned."""
    return datetime.fromisoformat(moment).astimezone().date()


def app_client(**options: Any) -> TestClient:
    """A client on a new app, at this computer's address: the app refuses the test client's usual "testserver"."""
    return TestClient(create_app(), base_url="http://127.0.0.1", **options)


class Api:
    """Calls to the API that expect success, and record makers with sensible defaults."""

    def __init__(self, client: TestClient):
        self.client = client

    def get(self, path: str, **params: Any) -> Any:
        response = self.client.get(f"/api{path}", params=params)
        assert response.status_code == 200, response.text
        return response.json()

    def post(self, path: str, **body: Any) -> Any:
        response = self.client.post(f"/api{path}", json=body)
        assert response.status_code in (200, 201), response.text
        return response.json()

    def patch(self, path: str, **body: Any) -> Any:
        response = self.client.patch(f"/api{path}", json=body)
        assert response.status_code == 200, response.text
        return response.json()

    def delete(self, path: str) -> None:
        response = self.client.delete(f"/api{path}")
        assert response.status_code == 204, response.text

    def org(self, name: str = "Brightline Logistics", **fields: Any) -> dict:
        return self.post("/organizations", name=name, **fields)

    def contact(self, first_name: str = "Maria", **fields: Any) -> dict:
        return self.post("/contacts", first_name=first_name, **fields)

    def deal(self, name: str = "Website redesign", **fields: Any) -> dict:
        return self.post("/deals", **({"name": name, "value_cents": 3_600_000, "close_date": days(30)} | fields))

    def activity(self, description: str = "Called about the quote", **fields: Any) -> dict:
        return self.post("/activities", description=description, **fields)

    def move(self, deal_id: int, stage: str, index: int = 0, close_date: str | None = None) -> dict:
        return self.post(f"/deals/{deal_id}/move", stage=stage, index=index, close_date=close_date)

    def column(self, stage: str) -> list[str]:
        """The names of the deals in a stage's column, top first. Checks the places run 0 to n - 1."""
        column = sorted((d for d in self.get("/deals") if d["stage"] == stage), key=lambda d: d["position"])
        assert [d["position"] for d in column] == list(range(len(column)))
        return [d["name"] for d in column]
