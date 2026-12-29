"""One JSON line per event. Never log names, phone numbers, messages or tokens."""
import json
import logging
import sys
import traceback
from datetime import UTC, datetime

STANDARD = set(vars(logging.makeLogRecord({}))) | {"message", "asctime"}


class JsonFormatter(logging.Formatter):
    def format(self, record):
        line = {"time": datetime.now(UTC).isoformat(), "level": record.levelname, "event": record.getMessage()}
        line.update({k: v for k, v in vars(record).items() if k not in STANDARD})
        if record.exc_info:
            kind, _, trace = record.exc_info
            # The error text is left out: a database error can quote a customer's details.
            line["error"] = kind.__name__
            line["trace"] = [f"{f.filename}:{f.lineno} {f.name}" for f in traceback.extract_tb(trace)][-12:]
        return json.dumps(line, default=str)


def set_up_logging() -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    log = logging.getLogger("snf")
    log.handlers = [handler]
    log.setLevel(logging.INFO)
    log.propagate = False
    # Our own line replaces uvicorn's, which would print full addresses with search text.
    logging.getLogger("uvicorn.access").disabled = True
