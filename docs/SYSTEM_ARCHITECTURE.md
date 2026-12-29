# System architecture

## 1. Overview

```mermaid
flowchart LR
  V[Visitor] --> CF[Cloudflare Pages<br/>ready-made pages]
  V -->|photos| CL[Cloudinary]
  V -->|order message| WA[WhatsApp]
  V -->|enquiry| API[FastAPI on Render]
  AD[Staff] --> CF
  AD -->|log in| FB[Firebase Authentication]
  AD -->|token and changes| API
  AD -->|signed photo upload| CL
  API --> DB[(Neon PostgreSQL)]
  API -->|check token| FB
  API -->|notice| BR[Brevo email]
  API -->|Publish| HK[Cloudflare build]
  HK -->|reads content| API
  HK --> CF
```

## 2. The central decision: build public pages in advance

**Problem.** The free backend sleeps after 15 minutes and takes about a minute to wake. A normal React site would show visitors a loading spinner for that minute. Search engines and WhatsApp link previews would also see an empty page.

**Solution.** All content lives in the database. When staff press Publish, Cloudflare builds the site, reads the content from the API once, and saves each page as finished HTML in both languages. Visitors get those files from Cloudflare.

| Benefit | Cost |
|---|---|
| Public pages never wait for the backend | A change is live after a build, not instantly. 11 seconds on one computer. To be measured on Cloudflare |
| Browsing and WhatsApp orders work even if the backend or database is down | Prices on the page can be briefly old. The team confirms each order, and the page says so |
| Search engines and link previews get full pages | Up to 500 publishes a month |

This keeps the rule that product data comes from the database and is never written into frontend code.

**Proven in Phase 2:** the build makes 44 finished pages in both languages from sample data. It has not yet run on Cloudflare Pages itself.

**How it is built.** React Router 8 can generate pages at build time from a list of addresses, with no server of its own. Each route has a loader that calls the API during the build. The first task of Phase 2 is a small proof of this with two languages, one product page and the admin area on Cloudflare Pages. If it does not work cleanly, the fallback is a build script that saves the API responses as JSON files, which the app then reads.

**Safety rules**
- The build waits up to 3 minutes for the API to wake.
- If content cannot be read, or there are no active products, the build fails and the current site stays live.
- Each build reads all content once, into one file, so every page shows the same moment. It waits up to three minutes for a sleeping server. If anything essential is missing, it stops and the current site stays live.
- Dashboard screens are also finished files, but empty until login. They hold no data.
- Only published content is returned by public endpoints, so drafts cannot leak into a build.

## 3. Request paths

| Action | Path | Backend needed |
|---|---|---|
| View any public page | Cloudflare | No |
| Filter and search products | In the browser, over the page's own data | No |
| Order on WhatsApp | Browser to WhatsApp | No |
| Send enquiry | Browser → API → database → email | Yes |
| Admin work | Browser → API → database | Yes |
| Publish | API → Cloudflare → API | Yes |

Searching in the browser suits a catalogue of up to a few hundred products. Beyond that, search moves to the API, whose filters already exist.

## 4. Backend structure

```
backend/
├── app/
│   ├── main.py            app, CORS, error handlers
│   ├── core/              config, logging, security, rate limits
│   ├── db/                engine, session
│   ├── models/            SQLAlchemy tables
│   ├── schemas/           Pydantic input and output
│   ├── routers/           public/ and admin/, one file per module
│   ├── services/          business rules, one file per module
│   └── integrations/      firebase, cloudinary, brevo, turnstile, cloudflare
├── alembic/               migrations
├── scripts/               create_admin.py, seed.py, erase_old_enquiries.py
└── tests/
```

- **Routers** handle web requests and permissions, and nothing else.
- **Services** hold the rules and talk to the database.
- **Integrations** wrap outside services, so each can be replaced or faked in tests.

## 5. Images

1. Staff pick a photo. The browser asks the API for permission to upload.
2. The API checks the admin and returns a short-lived signature tied to one folder and allowed formats.
3. The browser sends the photo straight to Cloudinary.
4. The browser gives the image ID to the API. The API confirms with Cloudinary that it exists, is an image, and is within limits, then saves it.

The page asks for WebP or AVIF automatically, in four fixed widths only (400, 800, 1200, 1600 px), to limit free credits used. Photos below the first screen load as the visitor scrolls. Every image has a stored width and height, so the page does not jump.

Deleting an image removes the database record first, then the Cloudinary file. Files left behind by a failed step are written to the log. A script that lists them is planned for Phase 5.

## 6. Languages

- Buttons and labels: `en.json` and `mr.json` in the frontend.
- Business text: each translatable field stores all languages together, for example `{"en": "Gavran eggs", "mr": "गावरान अंडी"}`.
- English is required. If Marathi is missing, the English text shows, and the admin lists what is untranslated.
- Adding Hindi later means a new label file, a new route prefix and a third box in the admin. The tables do not change.

## 7. Failure behaviour

| Fails | Visitors | Staff |
|---|---|---|
| Render | Browse and order normally. Enquiry offers WhatsApp | Cannot log in to the dashboard |
| Neon | Same as above | Same as above |
| Firebase | No effect | Cannot log in |
| Cloudinary | Text and prices work, photos show their description | Uploads fail |
| Brevo | No effect | No email, enquiry visible in the dashboard |
| Cloudflare build | Current site stays live | Told that publishing failed, can retry |
| Cloudflare itself | Site down | Site down |

## 8. Environments

| | Local | Test site | Production |
|---|---|---|---|
| Setting | `local` | `staging` | `production` |
| Frontend | Vite | Cloudflare Pages, hidden from search engines | Cloudflare Pages |
| Backend | uvicorn | Render, Singapore | Render, Singapore |
| Database | Own PostgreSQL | Neon project `nutri-egg-test`, Singapore | Neon project `nutri-egg`, Singapore |
| Firebase | Emulator | Project `nutri-egg-test` | Project `nutri-egg` |
| Cloudinary folder | Stand-in | `snf/dev` | `snf/prod` |
| Sample content | Yes | Yes | Refused |

Both online servers share Render's 750 free hours a month, so the test server is switched off after launch when it isn't needed.

[Neon](https://neon.com/docs/introduction/regions) and [Render](https://render.com/docs/regions.md) both offer Singapore, the closest shared region to Maharashtra. Render's page does not say whether free services can choose it, so this is checked at setup. If not, both move together to the same other region.

## 9. Logging and monitoring

- Structured logs with a request ID, path, status and duration. No names, phone numbers, messages or tokens.
- `GET /health/live` answers without touching the database. `GET /health/ready` also checks the database.
- Weekly look at Neon, Cloudinary and Cloudflare usage in the first two months, then monthly.
