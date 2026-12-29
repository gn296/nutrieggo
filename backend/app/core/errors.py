"""One error format for the whole API. Codes are listed in docs/API_DOCUMENTATION.md."""
import logging

import psycopg.errors
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError, IntegrityError, OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeout
from starlette.exceptions import HTTPException

log = logging.getLogger("snf")

DEFAULTS = {
    "bad_request": (400, "The request could not be read."),
    "not_authenticated": (401, "Please log in again."),
    "not_authorised": (403, "This account does not have access."),
    "not_found": (404, "Not found."),
    "conflict": (409, "This conflicts with something already saved."),
    "too_large": (413, "The request is too large."),
    "validation_error": (422, "Please check the highlighted fields."),
    "rate_limited": (429, "Too many requests. Please wait and try again."),
    "server_error": (500, "Something went wrong on our side."),
    "service_unavailable": (503, "This service is not answering. Please try again shortly."),
}

# Database rule name: (field, code)
RULES = {
    "compare_above_price": ("compare_at_price", "must_be_above_price"),
    "max_quantity": ("max_quantity", "below_minimum"),
    "confirmed": ("confirmed_by", "needed_before_active"),
    "permission": ("permission_note", "needed_before_active"),
    "reviewed": ("reviewed_by", "needed_before_published"),
}


class ApiError(Exception):
    def __init__(self, code: str, message: str | None = None, fields: dict | None = None, headers: dict | None = None):
        self.code = code
        self.status, default = DEFAULTS[code]
        self.message = message or default
        self.fields = fields
        self.headers = headers


def invalid(**fields: str) -> ApiError:
    return ApiError("validation_error", fields=fields)


def render(error: ApiError, request_id: str | None) -> JSONResponse:
    body = {"code": error.code, "message": error.message, "request_id": request_id}
    if error.fields:
        body["fields"] = error.fields
    return JSONResponse({"error": body}, status_code=error.status, headers=error.headers)


def respond(request: Request, error: ApiError) -> JSONResponse:
    return render(error, getattr(request.state, "request_id", None))


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    def api_error(request, exc):
        return respond(request, exc)

    @app.exception_handler(RequestValidationError)
    def bad_input(request, exc):
        fields = {}
        for e in exc.errors():
            if e["type"] == "json_invalid":
                return respond(request, ApiError("bad_request"))
            where = ".".join(str(part) for part in e["loc"][1:]) or "body"
            fields.setdefault(where, "required" if e["type"] == "missing" else e["type"])
        return respond(request, ApiError("validation_error", fields=fields))

    @app.exception_handler(HTTPException)
    def http_error(request, exc):
        codes = {401: "not_authenticated", 403: "not_authorised", 404: "not_found"}
        if exc.status_code == 405:
            error = ApiError("bad_request", "This address does not accept that kind of request.", headers=exc.headers)
            error.status = 405
            return respond(request, error)
        return respond(request, ApiError(codes.get(exc.status_code, "bad_request")))

    @app.exception_handler(IntegrityError)
    def integrity(request, exc):
        """The database holds the final rules. Its refusals become ordinary field errors."""
        found = exc.orig
        name = found.diag.constraint_name or ""
        if isinstance(found, psycopg.errors.UniqueViolation):
            column = name.removeprefix(f"uq_{found.diag.table_name}_")
            return respond(request, ApiError("conflict", fields={column: "taken"}))
        if isinstance(found, (psycopg.errors.ForeignKeyViolation, psycopg.errors.RestrictViolation)):
            return respond(request, ApiError("conflict"))
        if isinstance(found, psycopg.errors.NotNullViolation):
            return respond(request, ApiError("validation_error", fields={found.diag.column_name: "required"}))
        rule = name.removeprefix(f"ck_{found.diag.table_name}_")
        field, code = RULES.get(rule, (rule, "not_allowed"))
        return respond(request, ApiError("validation_error", fields={field: code}))

    @app.exception_handler(DataError)
    def unreadable(request, exc):
        return respond(request, ApiError("bad_request"))

    @app.exception_handler(OperationalError)
    @app.exception_handler(PoolTimeout)
    def database_away(request, exc):
        log.error("database not answering", extra={"error": type(exc).__name__})
        return respond(request, ApiError("service_unavailable"))
