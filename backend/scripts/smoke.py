"""Checks a site that is online. Changes nothing and needs no password:

    python -m scripts.smoke --api https://… --site https://… [--live]
"""
import argparse
import sys
import time

import httpx

failed = 0


def check(name: str, good: bool, found: object = "") -> None:
    global failed
    failed += not good
    print(("ok    " if good else "WRONG ") + name + ("" if good else f"  [{found}]"))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", required=True)
    parser.add_argument("--site", required=True)
    parser.add_argument("--live", action="store_true", help="the real site, which search engines may list")
    given = parser.parse_args()
    api, site = given.api.rstrip("/"), given.site.rstrip("/")
    web = httpx.Client(timeout=90, follow_redirects=False)

    started = time.monotonic()
    while True:  # the free server may be asleep
        try:
            status = web.get(f"{api}/health/ready").status_code
        except httpx.HTTPError as error:
            status = type(error).__name__
        if status == 200 or time.monotonic() - started > 180:
            break
        time.sleep(3)
    check(f"server and database answer (after {time.monotonic() - started:.0f} s)", status == 200, status)
    if status != 200:
        return 1

    products = web.get(f"{api}/api/v1/products").json()
    check("products are in the database", products.get("total", 0) > 0, products)
    check("the API's own pages are hidden", web.get(f"{api}/openapi.json").status_code == 404)
    check("the dashboard's data needs a login", web.get(f"{api}/api/v1/admin/products").status_code == 401)
    allowed = web.get(f"{api}/api/v1/settings", headers={"Origin": site}).headers.get("access-control-allow-origin")
    check("the website may talk to the server", allowed == site, allowed)
    other = web.get(f"{api}/api/v1/settings", headers={"Origin": "https://example.com"}).headers
    check("other websites may not", "access-control-allow-origin" not in other)

    for path in ("/", "/mr", "/products", "/contact", "/admin", "/admin/enquiries"):
        page = web.get(site + path)
        check(f"page {path} opens", page.status_code == 200, page.status_code)
        if not path.startswith("/admin"):
            hidden = 'content="noindex"' in page.text
            check(f"page {path} is {'open to' if given.live else 'hidden from'} search engines", hidden != given.live)
    home = web.get(f"{site}/")
    check("safety headers are sent", "frame-ancestors" in home.headers.get("content-security-policy", ""))
    item = products["items"][0]["slug"]
    check("a product page opens", web.get(f"{site}/products/{item}").status_code == 200)
    check("a missing page says so", web.get(f"{site}/no-such-page").status_code == 404)
    old = web.get(f"{site}/index")
    check("an old address moves on", old.status_code in (301, 302, 308), old.status_code)
    check("the site was built from the database", "content_read_at" in web.get(f"{site}/version.json").text)

    # Last, because it uses up this computer's allowance for a minute. Each try claims to be someone else.
    codes = [web.get(f"{api}/api/v1/admin/products", headers={
        "Authorization": "Bearer wrong", "X-Forwarded-For": f"203.0.113.{n}", "True-Client-IP": f"203.0.113.{n}",
        "X-Real-IP": f"203.0.113.{n}", "CF-Connecting-IP": f"203.0.113.{n}"}).status_code for n in range(1, 31)]
    check("a faked address does not get past the limits", 429 in codes, codes)
    print("All checks passed." if not failed else f"{failed} checks need attention.")
    print("Still to prove by hand: while this computer is limited, a phone on mobile data can open the dashboard's login.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
