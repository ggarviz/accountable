"""What every area's routes share: a database connection per request, error replies and text fields."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from pydantic import AfterValidator, BeforeValidator
from pydantic_core import PydanticCustomError
from sqlalchemy import Connection, Table, select


def _connection(request: Request) -> Iterator[Connection]:
    """One transaction per request: committed when the route succeeds, rolled back when it fails.

    Its scope below ends it before the reply is sent, so a commit that fails gets an error reply (RUN-4).
    FastAPI's default scope ends it after.
    """
    with request.app.state.engine.begin() as conn:
        yield conn


Conn = Annotated[Connection, Depends(_connection, scope="function")]


def not_found(what: str) -> HTTPException:
    """A 404 reply, such as "Deal not found"."""
    return HTTPException(status_code=404, detail=f"{what} not found")


def invalid(field: str, message: str, where: str = "body") -> RequestValidationError:
    """A 422 reply naming the field and its problem, in the same shape as FastAPI's own."""
    return RequestValidationError([{"type": "value_error", "loc": (where, field), "msg": message}])


def check_exists(conn: Connection, table: Table, row_id: int | None, field: str, what: str) -> None:
    """Refuse a link to a record that doesn't exist, with a 422 on that field."""
    if row_id is None:
        return
    if conn.execute(select(table.c.id).where(table.c.id == row_id)).first() is None:
        raise invalid(field, f"{what} {row_id} doesn't exist")


def _required(value: str) -> str:
    value = value.strip()
    if not value:
        raise PydanticCustomError("blank", "Can't be blank")
    return value


def _blank_to_none(value: object) -> object:
    if isinstance(value, str):
        return value.strip() or None
    return value


RequiredText = Annotated[str, AfterValidator(_required)]
"""Text that must be there: spaces around it are removed, and blank text is refused."""

OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
"""Text that may be left out: spaces around it are removed, and blank text is saved as empty."""
