"""Rate limits kept in memory. They reset when the server restarts, which is accepted:
Turnstile is the main defence against form spam."""
import hmac
import time
from collections import deque
from threading import Lock

from fastapi import Request

from app.core.config import get_settings
from app.core.errors import ApiError


class RateLimiter:
    def __init__(self, *rules: tuple[int, int]):
        self.rules = rules  # (how many, in how many seconds)
        self.longest = max(seconds for _, seconds in rules)
        self.seen: dict[str, deque[float]] = {}
        self.lock = Lock()
        self.next_clean = 0.0

    def check(self, key: str) -> None:
        now = time.monotonic()
        with self.lock:
            if now > self.next_clean:
                self.seen = {k: v for k, v in self.seen.items() if v and v[-1] > now - self.longest}
                self.next_clean = now + 300
            times = self.seen.setdefault(key, deque())
            while times and times[0] <= now - self.longest:
                times.popleft()
            for allowed, seconds in self.rules:
                inside = [t for t in times if t > now - seconds]
                if len(inside) >= allowed:
                    wait = int(inside[-allowed] + seconds - now) + 1
                    raise ApiError("rate_limited", headers={"Retry-After": str(wait)})
            times.append(now)


public_limit = RateLimiter((120, 60))
enquiry_limit = RateLimiter((5, 600), (20, 86400))
failed_login_limit = RateLimiter((20, 60))
admin_limit = RateLimiter((300, 60))
upload_limit = RateLimiter((30, 600))
ALL = (public_limit, enquiry_limit, failed_login_limit, admin_limit, upload_limit)


def client_ip(request: Request) -> str:
    header = get_settings().client_ip_header
    if header and (value := request.headers.get(header)):
        # If several values arrive, only the last was added by the proxy nearest to us.
        return value.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def limit_public(request: Request) -> None:
    key = get_settings().build_api_key
    if key and hmac.compare_digest(request.headers.get("x-build-key", "").encode(), key.encode()):
        return
    public_limit.check(client_ip(request))
