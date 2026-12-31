# Nutrieggo: unified website

One website, under the brand Nutrieggo, for the whole business of Nevase Natural Farm and Nutrieggo LLP, Gulunche, Purandhar, Maharashtra. It replaces three separate sites:

| Current site | What it does today | Where it goes in the new site |
|---|---|---|
| [sandipnaturalfarms.com](https://sandipnaturalfarms.com/index) | Chicks, services, training, gallery, bookings | Chicks, Services, Training, Gallery, About |
| [snfchickenhub.in](https://snfchickenhub.in/) | Chicken and egg shop with prices | Products: Gavran Chicken, Gavran Eggs |
| [snfeggmart.in](https://snfeggmart.in/) | Egg information, franchise enquiries (Marathi first) | Gavran Eggs, Egg guide, FAQ, Partner with us |

**Status: Phase 1 is approved. The public website, the backend and the dashboard (Phases 2 to 4) are built, connected and tested together on one computer, with temporary content.** Nothing is online yet, because the hosting accounts do not exist. The files for an online test site are ready. [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) lists what is still open.

## Goals

1. A visitor understands within seconds that the farm sells Gavran chicken, eggs and chicks, and helps farmers start poultry farming.
2. A customer can send a complete WhatsApp order without creating an account.
3. Every enquiry is stored and can be followed up.
4. The farm's team can change products, prices, photos and text without a developer.
5. The running cost stays at zero, apart from domain renewals.

## Technology in one line each

- **Frontend:** React, Vite, JavaScript (JSX), Tailwind CSS, React Router, Axios, on Cloudflare Pages.
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy, Alembic, on Render.
- **Database:** Neon PostgreSQL.
- **Admin login:** Firebase Authentication.
- **Images:** Cloudinary.
- **Enquiry emails:** Brevo.

Reasons, limits and sources are in [TECH_STACK.md](docs/TECH_STACK.md).

## Documentation

| # | File | Read it for |
|---|---|---|
| 1 | README.md | This page |
| 2 | [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Findings from the three sites, scope, **decisions to approve, missing information** |
| 3 | [WEBSITE_WORKFLOW.md](docs/WEBSITE_WORKFLOW.md) | How customers and staff use the site |
| 4 | [WEBSITE_STRUCTURE.md](docs/WEBSITE_STRUCTURE.md) | Sitemap, page sections, components |
| 5 | [UI_UX_DESIGN_GUIDELINES.md](docs/UI_UX_DESIGN_GUIDELINES.md) | Colours, type, layout, motion, accessibility |
| 6 | [BRAND_GUIDELINES.md](docs/BRAND_GUIDELINES.md) | Logo, voice, claims register, photo shot list |
| 7 | [TECH_STACK.md](docs/TECH_STACK.md) | Technology choices and free-tier limits |
| 8 | [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | How the parts connect |
| 9 | [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Tables, relationships, constraints |
| 10 | [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Endpoints and formats |
| 11 | [AUTHENTICATION_AND_SECURITY.md](docs/AUTHENTICATION_AND_SECURITY.md) | Login, permissions, protection, privacy |
| 12 | [ADMIN_DASHBOARD_WORKFLOW.md](docs/ADMIN_DASHBOARD_WORKFLOW.md) | What staff can do and how |
| 13 | [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Setup and going live |
| 14 | [TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) | What is tested and what counts as passing |
| 15 | [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Phases, order, completion criteria |
| 16 | [FUTURE_IMPLEMENTATION.md](docs/FUTURE_IMPLEMENTATION.md) | Later features and what is ready for them |

**Which file wins.** Each fact has one home. Colours: file 5. Claims: file 6. Service limits: file 7. Tables: file 9. Endpoints: file 10. If two files disagree, the home file is right and the other needs fixing.

## Repository layout

```
/
├── README.md
├── docs/            the other 15 documents
├── frontend/        React application
├── backend/         FastAPI application
└── .github/         tests, migrations and backup workflows (added when the repository exists)
```

## Local setup

Details are in `backend/README.md` and `frontend/README.md`.

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env          # fill in values, never commit
alembic upgrade head
python -m scripts.seed --publish   # sample content, local only
uvicorn app.main:app --reload # http://localhost:8000/docs

# frontend, in a second terminal
cd frontend
npm ci
cp .env.example .env
npm run dev                   # http://localhost:5173
```

## Development rules

1. Build one website, not three.
2. Never write product names, prices or business text into frontend code. They come from the database.
3. Never publish a claim, service, testimonial or licence number that is not marked confirmed in [BRAND_GUIDELINES.md](docs/BRAND_GUIDELINES.md).
4. Never commit secrets. `.env` files are ignored by Git.
5. Change the database only through Alembic migrations.
6. Update the matching document in the same pull request as the code.
7. A feature is finished when its tests in [TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) pass, not before.
8. Ask before adding a dependency that is not in [TECH_STACK.md](docs/TECH_STACK.md).

Branches: `main` is live, work happens on `feature/<name>`, and changes merge through pull requests with passing tests.
