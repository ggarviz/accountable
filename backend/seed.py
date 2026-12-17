"""`npm run seed` (`python -m backend.seed`): replace all the data with the sample data (RUN-3).

It first copies the database beside it, with .backup before .db, replacing any earlier copy, so a
reset made by mistake doesn't lose real data. The rest is one transaction: cut short, it changes nothing.
"""

from pathlib import Path

from backend import db, settings
from backend.main import load_sample_data


def backup_path(path: Path) -> Path:
    """data/accountable.db is copied to data/accountable.backup.db."""
    return path.with_name(f"{path.stem}.backup{path.suffix}")


def reseed(path: Path) -> Path | None:
    """Back up the database at `path`, then empty it and load the sample data.

    Returns where the copy is, or None when there was no database to copy.
    """
    engine = db.make_engine(path)
    try:
        backup = None
        with db.setup_transaction(engine) as conn:
            if not db.is_empty(conn):
                backup = backup_path(path)
                db.copy_database(engine, backup)
                db.drop_tables(conn)
            db.create_tables(conn)
            load_sample_data(conn)
        return backup
    finally:
        engine.dispose()


def main() -> None:
    path = settings.db_path()
    backup = reseed(path)
    if backup is not None:
        print(f"Copied the data you had to {backup}")
    print(f"Loaded the sample data into {path}")


if __name__ == "__main__":
    main()
