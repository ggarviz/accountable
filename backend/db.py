"""The database: the engine, the one MetaData every area's tables join, and creating the tables.

Everything specific to SQLite lives here, so a move to another database changes only this module.
"""

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import Connection, Engine, MetaData, String, TypeDecorator, create_engine, event, inspect

metadata = MetaData()

_UTC_FORMAT = "%Y-%m-%dT%H:%M:%SZ"


class UtcDateTime(TypeDecorator):
    """A moment in time, stored as ISO 8601 text in UTC, such as 2026-12-15T18:40:00Z.

    The fixed format keeps text order the same as time order, so comparisons work in queries.
    """

    impl = String(20)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> str | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("A time stored in the database needs a time zone")
        return value.astimezone(timezone.utc).strftime(_UTC_FORMAT)

    def process_result_value(self, value: str | None, dialect) -> datetime | None:
        if value is None:
            return None
        return datetime.strptime(value, _UTC_FORMAT).replace(tzinfo=timezone.utc)


def make_engine(path: Path) -> Engine:
    """An engine for the database file at `path`. Nothing is opened until it's first used."""
    engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def turn_on_foreign_keys(dbapi_connection, _record) -> None:
        dbapi_connection.execute("PRAGMA foreign_keys = ON")

    return engine


@contextmanager
def setup_transaction(engine: Engine) -> Iterator[Connection]:
    """One transaction for tables and their data: all of it is saved, or none. Makes the database's folder.

    Python starts a transaction only before a change to rows, so creating or dropping a table would be saved at
    once. This one is started by hand. Until it ends, others read the data from before, and their changes wait.
    """
    Path(engine.url.database).parent.mkdir(parents=True, exist_ok=True)
    with engine.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        yield conn


def is_empty(conn: Connection) -> bool:
    """Whether the database has no tables yet."""
    return not inspect(conn).get_table_names()


def create_tables(conn: Connection) -> None:
    """Create any missing tables."""
    metadata.create_all(conn)


def drop_tables(conn: Connection) -> None:
    metadata.drop_all(conn)


def copy_database(engine: Engine, destination: Path) -> None:
    """Copy the whole database to `destination`, replacing any file there."""
    destination.unlink(missing_ok=True)
    source = engine.raw_connection()
    target = sqlite3.connect(destination)
    try:
        source.driver_connection.backup(target)
    finally:
        target.close()
        source.close()
