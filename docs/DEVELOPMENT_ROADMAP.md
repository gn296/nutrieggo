# Development roadmap

Each phase ends with something to look at and your approval. Dates are not given, because progress depends most on when photos and business information arrive.

## Phase 1: Research and documentation (done)

- [x] Study the three websites
- [x] Check free services and their limits
- [x] Define structure, theme, workflows, database and architecture
- [x] Write 16 documents
- [x] Approval of decisions D1 to D6 in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)

**Complete when:** decisions are answered. Missing business information is covered by the temporary data listed in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md).

## Phase 2: Design and frontend foundation (built)

**Progress on 29 December 2026:** steps 2.2 to 2.6 are built and tested in Chrome with temporary content. You said to go on, with no design changes. Step 2.1 works locally. Still open:
- trying it on Cloudflare Pages, which needs an account
- Safari and real phones
- a Marathi check by someone at the farm
- homepage loading, measured at 2.6 to 2.7 seconds on a simulated phone against a 2.5 second target. Marathi pages load 329 KB of fonts against a 200 KB target

| Step | Work | Needs |
|---|---|---|
| 2.1 | Proof: pages built in advance, two languages, admin area, on Cloudflare Pages | D2, D3 |
| 2.2 | Colours, fonts, basic components | Temporary logo, then the real file |
| 2.3 | Homepage on phone and desktop, in both languages. **Review point** | D1, D5, stand-in photos, then real ones |
| 2.4 | Products and product details with WhatsApp ordering | |
| 2.5 | About, Services, Training, Gallery, Contact, FAQ, Partner, policy pages | Sample services, then the confirmed list |
| 2.6 | Component, responsive and accessibility tests | |

Sample data sits in one separate file, saved exactly as the API sends it, and is marked as sample on screen.

**Complete when:** every public page works at all test widths in both languages, and you approve the design.

## Phase 3: Backend and database (built)

**Progress on 29 December 2026:** steps 3.1 to 3.6 are built. All 69 tests pass on PostgreSQL 16, with outside services faked. Still open, because each needs an account:
- a real check of Neon, Firebase, Cloudinary, Brevo, Turnstile and the Cloudflare build hook
- `create_admin` with a real Firebase project. It works with Firebase's local emulator
- the visitor address header on Render

| Step | Work |
|---|---|
| 3.1 | FastAPI project, configuration, logging, error format |
| 3.2 | Models, first migration, starting data |
| 3.3 | Firebase check, roles, automatic test of every admin route |
| 3.4 | Public endpoints and enquiries with email |
| 3.5 | Admin endpoints: products, gallery, content, settings, people |
| 3.6 | Upload signing and publishing |

**Complete when:** backend tests pass, and Swagger matches [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## Phase 4: Integration (built)

**Progress on 29 December 2026:** steps 4.1 to 4.6 are built and tested together on one computer, with a real PostgreSQL database and Firebase's own login emulator. From pressing Publish to live took 11 seconds there. On Cloudflare it will take longer, and is still to be measured.

Tests passed in Chrome: 69 backend, 27 unit and form, 41 for the public site, 15 for the dashboard. Still open:
- a real check of Firebase, Cloudinary, Turnstile and the Cloudflare build, which need accounts. Photo uploads in particular were tested against a stand-in
- the completion line below, with a real member of staff on a real phone
- dashboard labels are in English only. Marathi labels can be added if staff want them

| Step | Work |
|---|---|
| 4.1 | Build reads from the API, sample data removed. The build also writes `version.json` with `content_read_at`, which tells the dashboard that a publish is live |
| 4.2 | Enquiry form, including slow and failed cases |
| 4.3 | Admin: login, overview, products, quick price update |
| 4.4 | Admin: enquiries, gallery |
| 4.5 | Admin: content, settings, people |
| 4.6 | Publish from the dashboard, measured from click to live |

**Complete when:** a member of staff changes a price on a phone and sees it live without help.

## Phase 5: Testing and content

Full test plan, security checks, speed budgets, real devices, Marathi review, claims check, staff guide in Marathi, practice restore.

**Progress on 29 December 2026:** everything that needs no online account is done. Results are in section 10 of [TESTING_STRATEGY.md](TESTING_STRATEGY.md). The [staff guide](https://claude.ai/artifact/EaRtVTwwrRhXZhUq5eXUUW) is written in Marathi and English. Still open:
- real phones: one low-cost Android phone and one iPhone
- checks that need the real Firebase, Cloudinary, Turnstile, email, Render and Cloudflare accounts
- a Marathi speaker reading every page and the staff guide
- real photos, contact details, prices, services and policies

**Complete when:** no critical or high bugs remain, no temporary data is left, and the pre-launch lists are ticked.

## Phase 6: Launch

**Prepared:** settings for an online test site, the Render file, GitHub jobs for tests, database updates and backups, and a script that checks the site once it is online. Waiting for the accounts.

Production accounts, domain, redirects, final test, Search Console. Then daily checks in the first week and weekly checks of usage limits in the first two months.

**Complete when:** the live site passes the smoke test and all old addresses redirect.

## What must come first

```mermaid
flowchart LR
  D[Decisions] --> F2[2.1 Proof]
  F3[2.2 Components]
  H[2.3 Homepage]
  P[Logo and farm photos] --> T
  F2 --> F3 --> H --> PG[2.4 and 2.5 Pages] --> I[Phase 4]
  B[Phase 3 Backend] --> I --> T[Phase 5] --> G[Phase 6]
  S[Confirmed services, prices, policies, FSSAI] --> T
  DN[Domain access] --> G
```

Phase 3 can begin while Phase 2 pages are being finished, once the homepage is approved.

## Priority if time is short

| Must have | Should have | Can wait |
|---|---|---|
| Home, Products, Product details, Contact | Services, Gallery, About, FAQ | Blog, Partner page extras |
| WhatsApp ordering, stored enquiries | Training guides | Testimonials |
| Admin: products, prices, enquiries, publish | Admin: gallery, content | Activity screen, export |
| English and Marathi | Branch list | Hindi |
| Security checks, policies | | Order records |

## When a phase counts as done

1. Its completion line above is met.
2. Tests pass, and the results are shown, including anything skipped.
3. Documents match what was built.
4. You approve.
