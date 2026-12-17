"""The FastAPI app: `/api/health` and each business area's routes under `/api`.

This is the only file that lists the areas. On start-up, a new database is created and filled with
each area's sample data (RUN-2). Run it with `uv run uvicorn backend.main:app`.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from sqlalchemy import Connection

from backend import crm, db, settings

AREAS = (crm,)
"""Each area offers `router` and `load_sample_data(conn, today)`."""


def load_sample_data(conn: Connection) -> None:
    """Load every area's sample data, with its dates counted from today."""
    for area in AREAS:
        area.load_sample_data(conn, settings.today())


def create_app() -> FastAPI:
    """The app, on the database that ACCOUNTABLE_DB names."""
    engine = db.make_engine(settings.db_path())

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        with db.setup_transaction(engine) as conn:
            new = db.is_empty(conn)
            db.create_tables(conn)
            if new:
                load_sample_data(conn)
        yield
        engine.dispose()

    # FastAPI's /docs and /redoc pages load their scripts from the internet, which RUN-5 rules out.
    app = FastAPI(title="Accountable", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.state.engine = engine
    # A website can point its own name at this computer, and its pages could then read the data (RUN-6).
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        """Says the backend is up, for the dev script and the tests."""
        return {"status": "ok"}

    for area in AREAS:
        app.include_router(area.router, prefix="/api")
    return app


app = create_app()
