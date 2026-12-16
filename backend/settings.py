"""Settings read from the environment, and the backend's only clock.

- ACCOUNTABLE_DB: the database file. Defaults to data/accountable.db in the repo.
- ACCOUNTABLE_TODAY: a fixed today, as YYYY-MM-DD, for the tests.

`today()` and `now()` are the only places the backend asks for the date or the time.
"""

import os
from datetime import date, datetime, timezone
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parent.parent / "data" / "accountable.db"


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB)


def _fixed_today() -> date | None:
    value = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(value) if value else None


def today() -> date:
    """Today's date where the app runs, or ACCOUNTABLE_TODAY when it's set."""
    return _fixed_today() or date.today()


def now() -> datetime:
    """The current moment, in UTC.

    With ACCOUNTABLE_TODAY set, it's that day at the current local time of day, so records
    created in a test fall on the test's today.
    """
    fixed = _fixed_today()
    if fixed is None:
        return datetime.now(timezone.utc)
    return datetime.combine(fixed, datetime.now().time()).astimezone(timezone.utc)
