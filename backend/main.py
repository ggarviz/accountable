"""The FastAPI app: `/api/health` and each business area's routes under `/api`.

This is the only file that lists the areas. On start-up, a new database is created and filled with
each area's sample data (RUN-2). Run it with `uv run uvicorn backend.main:app`.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from sqlalchemy import Engine

from backend import crm, db, settings

AREAS = (crm,)
"""Each area offers `router` and `load_sample_data(conn, today)`."""


def load_sample_data(engine: Engine) -> None:
    """Load every area's sample data, with its dates counted from today."""
    with engine.begin() as conn:
        for area in AREAS:
            area.load_sample_data(conn, settings.today())


def create_app() -> FastAPI:
    """The app, on the database that ACCOUNTABLE_DB names."""
    engine = db.make_engine(settings.db_path())

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if db.create_tables(engine):
            load_sample_data(engine)
        yield
        engine.dispose()

    # FastAPI's /docs and /redoc pages load their scripts from the internet, which RUN-5 rules out.
    app = FastAPI(title="Accountable", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.state.engine = engine

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        """Says the backend is up, for the dev script and the tests."""
        return {"status": "ok"}

    for area in AREAS:
        app.include_router(area.router, prefix="/api")
    return app


app = create_app()
