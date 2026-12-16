"""B-46: the clock and the database the app uses for real. The other tests fix today and name their own database."""

from datetime import date, datetime, timedelta, timezone

import pytest

from backend import settings


def test_b46_without_settings_the_clock_is_the_computers(monkeypatch: pytest.MonkeyPatch):
    """FMT-3: today is the computer's local date, and now is this moment in UTC."""
    monkeypatch.delenv("ACCOUNTABLE_TODAY", raising=False)

    before, today, after = date.today(), settings.today(), date.today()
    assert before <= today <= after  # The same day, unless the test runs across midnight.

    now = settings.now()
    assert now.tzinfo is timezone.utc
    assert abs(datetime.now(timezone.utc) - now) < timedelta(seconds=10)


def test_b46_a_fixed_today_keeps_the_time_of_day(monkeypatch: pytest.MonkeyPatch):
    """Spec 4.1: what a test creates falls on the test's today, where the computer is."""
    monkeypatch.setenv("ACCOUNTABLE_TODAY", "2026-07-04")
    assert settings.today() == date(2026, 7, 4)
    assert settings.now().astimezone().date() == date(2026, 7, 4)


def test_b46_the_database_is_the_one_in_data_unless_another_is_named(monkeypatch: pytest.MonkeyPatch):
    """RUN-2. Only the path is read, so the real database isn't opened."""
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    assert settings.db_path().parts[-2:] == ("data", "accountable.db")
    monkeypatch.setenv("ACCOUNTABLE_DB", "data/other.db")
    assert settings.db_path().name == "other.db"
