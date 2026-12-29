# Testing strategy

A feature is complete when its automated tests pass, it has been used on a real phone, and it works in both languages.

## 1. Tools

| Level | Tool | When |
|---|---|---|
| Frontend units and components | Vitest, Testing Library | Every pull request |
| Backend and API | pytest against real PostgreSQL in a container | Every pull request |
| Whole journeys | Playwright on Chrome, and `e2e/webkit/check.mjs` on WebKit, the engine inside Safari | Before each merge to `main` |
| Accessibility | axe, inside Playwright | Same |
| Speed | Lighthouse | Before release |
| Packages and secrets | `npm audit`, `pip-audit`, secret scanning | Every pull request |

Outside services are faked in automated tests, so no test sends a real email or uses up free limits. Each is checked once for real before launch.

## 2. Frontend

| Area | Checks |
|---|---|
| WhatsApp link | Right number and format. Marathi, `&`, `#`, new lines and ₹ survive encoding. Right total. Out-of-stock option cannot be ordered. Missing price says "Ask for price" |
| Product browsing | Category filter, in-stock filter, search in both languages, filter kept in the address, no results message |
| Option picker | Price changes with the option, minimum and maximum quantity respected |
| Enquiry form | Each rule, messages in both languages, slow server message, failure keeps the text, no double sending |
| Routing | Every page opens directly in both languages, language switch stays on the page, unknown address shows Not found |
| Generated pages | Finished HTML contains product name, price, title, description and language links, with JavaScript off |
| Hidden sections | Empty testimonials, services or gallery leave no gap or empty heading |
| Admin | Guarded pages, unsaved changes warning, publish bar, 409 message |

## 3. Backend

| Area | Checks |
|---|---|
| Authentication | No token, broken token, expired, revoked, wrong Firebase project: all 401 |
| Authorisation | Not an admin, inactive admin, editor on an owner route: all 403. **One test walks through every `/admin` route automatically**, so a new route cannot be forgotten |
| Public endpoints | Drafts, archived items and private settings never appear |
| Products | Create, edit, archive, restore. Duplicate slug. Active without an option is refused. Old price must be above price |
| Enquiries | Saved correctly, phone cleaned, email failure does not lose the enquiry, trap field, limits |
| Publishing rules | Services, training posts and testimonials cannot go live without their confirmation fields |
| Database | Migrations run up from empty, down one and up again. Constraints work |
| Errors | Forced crash returns a general message and no internal detail |

## 4. Security

- Try to create a Firebase account through its public API. Must fail.
- Upload an SVG, a renamed program file, and an 11 MB image. All refused.
- Reuse an upload signature for another folder, and after it expires. Refused.
- Send `<script>` in every text field, then view it in the dashboard and on the public page.
- Send a faked `X-Forwarded-For` header. The limit still applies.
- Search the built website files for every secret name and value.
- Request the API from a domain that is not allowed.
- Go through the launch checklist in [AUTHENTICATION_AND_SECURITY.md](AUTHENTICATION_AND_SECURITY.md).

## 5. Responsive and visual

| Width | Stands for |
|---|---|
| 360, 390 | Android phones, iPhone |
| 768 | Tablet |
| 1024, 1280, 1440 | Laptop, desktop |

At each width, in both languages: no sideways scrolling, no cut Marathi letters, touch targets at least 44 px, photos not stretched, bottom order bar not covering content.

**Real devices before launch:** one low-cost Android phone with Chrome, one iPhone with Safari, one Windows laptop.

## 6. Performance budgets

Measured with Lighthouse mobile settings, on Home, Products and one product page.

| Measure | Budget |
|---|---|
| Largest content visible | 2.5 seconds |
| Layout shift | 0.1 |
| Blocking time | 200 ms |
| JavaScript on public pages, compressed | 150 KB |
| Fonts for one language | 200 KB |
| Images on first screen | 250 KB |
| Whole homepage after scrolling | 1.2 MB |
| Lighthouse: accessibility, SEO, best practices | 95 or more |
| API reply when awake, 95 of 100 requests | 500 ms |

Cold start is measured separately and written into the staff guide.

## 7. Search and sharing

Unique title and description for each page and language, one main heading, sitemap with both languages, `robots.txt` blocking `/admin`, product details for Google using real prices only, and a correct preview when a link is shared on WhatsApp.

## 8. Content check by people

- Marathi speaker from the farm reads every page.
- Owner confirms every price, phone number and address.
- Every claim is marked Confirmed in the register.
- Training content has a named reviewer.
- Every temporary item in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) is replaced. An automated check stops the production build if one remains. Only a general-scene stand-in photo may stay, if the owner accepts it by name.

## 9. Bugs

| Level | Example | Rule |
|---|---|---|
| Critical | Wrong WhatsApp number, data exposed, admin open to anyone | Stops release |
| High | Form fails on iPhone, wrong price | Stops release |
| Medium | Layout broken at one width | Fix before launch, or list with the owner's agreement |
| Low | Small spacing issue | Backlog |

Each critical or high bug gets a test that fails before the fix.

## 10. Results on 29 December 2026

All on one computer, with sample content.

| Check | Result |
|---|---|
| Automated tests, run again after the test data was added | 69 backend, 27 unit and form, 45 public site, 15 dashboard: all pass |
| WebKit 2.52 on Linux | 14 pages in both languages at 450 and 1280 wide, menu, WhatsApp order, photo viewer, enquiry form, dashboard login and price change: all pass. It does not replace a real iPhone |
| Homepage, simulated phone | Main content in 2.4 seconds in both languages |
| Products and product page | 2.2 and 1.4 seconds |
| Lighthouse scores | Speed 97 to 100, accessibility 100, best practices 100. SEO 100 with indexing on, checked on the homepage and egg page |
| Fonts | English 61 KB. Marathi 203 KB, just over the 200 KB budget |
| `<script>` in text | Tested in an enquiry and a product description. Shown as plain words, never run |
| Faked visitor address, other website addresses, bad logins | Refused, or still limited |
| Secrets in the built files | None found. Checked by a test on every run |
| Backup and restore | Encrypted copy restored into an empty database. Every row matched, and the API ran on it. The wrong key and a database in use were both refused |

**Not checked yet:** creating an account through Firebase's public API, Cloudinary's own refusal of SVG, renamed or 11 MB files, expired upload signatures, the visitor address on Render, email, Turnstile, online speed, real phones.
