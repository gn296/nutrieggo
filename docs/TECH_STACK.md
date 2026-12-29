# Technology stack

Limits were checked on **29 December 2026** from the linked pages. Free plans change, so check again before Phase 6.

## 1. Selected

| Need | Choice | Why |
|---|---|---|
| Interface | React 19, JavaScript (JSX) | Your preference, large community |
| Build | Vite 8 | Your preference |
| Routing and page generation | React Router 8, in the mode that builds pages in advance | One library covers navigation and search-friendly pages |
| Styling | **Tailwind CSS 4** | Chosen over Material UI. Material UI brings its own recognisable look, which we would spend time removing. Tailwind lets us build our own |
| API calls | Axios | Your preference |
| Forms | Plain React for the public enquiry form. React Hook Form when the admin is built | One short form does not need a library. The admin has many |
| Languages | A small function of our own, with one text file per language | Two languages of labels do not need a library, and pages stay lighter. Business text comes from the database |
| Backend | Python, FastAPI, Pydantic 2 | Your preference, gives Swagger documentation |
| Database access | SQLAlchemy 2, Alembic, psycopg 3 | Models and migrations |
| Rate limits | About 40 lines of our own | Limits per person and per address, with no extra package |
| Tests | Vitest, Testing Library, Playwright, pytest | See [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |

Exact frontend versions are in `frontend/package-lock.json`. Backend versions are in `backend/requirements.txt`, on Python 3.13.

## 2. Free services

| Service | For | Free limits that matter to us | What happens at the limit |
|---|---|---|---|
| **[Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/index.md)** | Public site and admin | 500 builds a month, one at a time, 20,000 files, 25 MiB a file. [Static traffic is unmetered](https://flaviocopes.com/hosting-free-tiers/) | No new builds until next month. The live site stays up |
| **[Render](https://render.com/docs/free.md)** | FastAPI | 750 hours a month, 512 MB memory. Sleeps after 15 minutes, about a minute to wake. Files are not kept. Email ports 25, 465 and 587 blocked. Render says not to use it for production | Suspended until next month |
| **[Neon](https://neon.com/pricing.md)** | PostgreSQL | 1 GB storage per project, 100 compute hours a month, 5 GB outgoing data, sleeps after 5 minutes, 6 hours of history | Storage full: writes stop. Hours or data used up: database paused until next month |
| **[Firebase Authentication](https://firebase.google.com/pricing?hl=EN)** | Admin login | Email and Google login included, far above a handful of staff | Not a practical concern |
| **[Cloudinary](https://cloudinary.com/pricing.md)** | Photos | 25 credits a month, 3 users, 10 MB per image. [One credit](https://cloudinary.com/documentation/developer_onboarding_faq_credits.md) is 1 GB stored, 1 GB delivered or 1,000 transformations | Warnings, then the account can be disabled |
| **[Brevo](https://www.brevo.com/features/email-api/)** | Enquiry notice to the team | 300 emails a day, sent over HTTPS, no card | Extra emails not sent. Enquiries are still saved |
| **[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/plans)** | Stops form spam | 20 widgets, unlimited checks | Not a practical concern |
| **[Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/limits/)** | Visitor counts | Free | Not a practical concern |
| **GitHub** | Code, tests, backups | Private repository with free monthly automation minutes. Confirm the current allowance at setup | Automation waits until next month |
| **WhatsApp link** | Orders | Free, no API account | None |

The only expected cost is renewing the domains.

## 3. Changes from the suggested list

| Suggested | Decision | Reason |
|---|---|---|
| Vercel | **Not used** | Its [terms](https://vercel.com/legal/terms.md) say a Hobby plan is only for "personal or non-commercial use" |
| Firebase Storage | **Not used** | Now [needs the pay-as-you-go Blaze plan](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) |
| Firestore | **Not used** | No feature needs it. PostgreSQL covers everything |
| FormSubmit | **Not used** | Sends email only. Enquiries must be stored, and [its archive lasts 30 days](https://splitforms.com/reviews/formsubmit) |
| Google Analytics | **Not used** | Cloudflare's is lighter. Google's can be added if advertising starts |
| Google Maps | Kept, as a normal embedded map | Loads only when tapped, no API key |
| Google login for admins | Off at launch | One login method is easier to secure. Can be switched on |

## 4. The one real weakness: Render's free tier

Render itself advises against free services for production. We use it knowing that, and limit the effect:

1. Public pages do not call it. They are built in advance (see [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)).
2. WhatsApp ordering does not call it.
3. The enquiry form wakes it when the visitor starts typing.
4. Staff see "Starting the server, this can take a minute" at login.

We do not plan to ping it all day to keep it awake. The free hours would just cover one service, but it would be working around the plan, and Render can restart free services at any time.

**When to pay:** if staff find the wait unacceptable or enquiries are being lost, upgrading this one service is the first money worth spending. Check the current price then.

## 5. Alternatives if a service stops suiting us

| Service | Alternative | Note |
|---|---|---|
| Cloudflare Pages | Cloudflare Workers static assets, Netlify | Netlify's free plan charges [15 of 300 monthly credits per live deploy](https://flaviocopes.com/hosting-free-tiers/), about 20 publishes |
| Render | Google Cloud Run | Free allowance is generous, but [a card is required and spending is not capped](https://flaviocopes.com/hosting-free-tiers/) |
| Neon | Supabase, or any PostgreSQL host | Standard PostgreSQL, moved with a dump and restore |
| Cloudinary | Neon Object Storage (5 GB free per project), Cloudflare R2 | We would resize images ourselves |
| Brevo | [Resend, 100 a day](https://www.brevo.com/blog/best-transactional-email-api/) | Same kind of API |
| Firebase Authentication | Any provider issuing signed tokens | Only one backend file changes |

## 6. Expected use against limits

These are estimates to check against real numbers after launch.

| Resource | Basis | Estimate | Limit |
|---|---|---|---|
| Builds | 5 publishes a day | 150 a month | 500 |
| Neon compute | Awake 6 hours a day at the smallest size (0.25) | About 45 hours | 100 |
| Neon storage | Text and enquiries only, no images | Well under 100 MB | 1 GB |
| Cloudinary | 300 photos at 3 MB is 0.9 credits stored. 10,000 visits at 1 MB of images is 10 credits | About 11 to 12 credits | 25 |

**Cloudinary is the first limit we would reach**, at roughly 20,000 visits a month. The image size budget in the testing document protects it.
