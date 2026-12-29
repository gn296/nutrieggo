import logging
import time
import uuid

from starlette.requests import Request

from app.core.errors import ApiError, render

log = logging.getLogger("snf")
MAX_BODY = 100 * 1024


class RequestContext:
    """Gives each request an ID, writes one log line, caps its size, and hides internal errors."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        request_id = uuid.uuid4().hex
        scope.setdefault("state", {})["request_id"] = request_id
        started, status, sent = time.perf_counter(), 500, False

        async def whole_body():
            """Reads the body before anything else runs. It is at most 100 KB."""
            parts, size = [], 0
            while True:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return message
                parts.append(message.get("body", b""))
                size += len(parts[-1])
                if size > MAX_BODY:
                    raise ApiError("too_large")
                if not message.get("more_body"):
                    return {"type": "http.request", "body": b"".join(parts), "more_body": False}

        async def tagged(message):
            nonlocal status, sent
            if message["type"] == "http.response.start":
                sent = True
                status = message["status"]
                headers = message.setdefault("headers", [])
                headers.append((b"x-request-id", request_id.encode()))
                headers.append((b"x-content-type-options", b"nosniff"))
                if scope["path"].startswith("/api/v1/admin"):
                    headers.append((b"cache-control", b"no-store"))
            await send(message)

        try:
            length = Request(scope).headers.get("content-length", "0")
            if length.isdigit() and int(length) > MAX_BODY:
                raise ApiError("too_large")
            first = await whole_body()

            async def replay():
                nonlocal first
                message, first = first, None
                return message or await receive()

            await self.app(scope, replay, tagged)
        except ApiError as error:
            await render(error, request_id)(scope, receive, tagged)
        except Exception:
            log.exception("unexpected error", extra={"request_id": request_id})
            if not sent:
                await render(ApiError("server_error"), request_id)(scope, receive, tagged)
        finally:
            log.info("request", extra={
                "request_id": request_id, "method": scope["method"], "status": status,
                "path": scope["path"][:200],  # without the query, which can hold a customer's name
                "ms": round((time.perf_counter() - started) * 1000),
            })
