# Website frontend

The public website and the dashboard (`/admin`). Needs Node 22 or later.

```bash
npm ci
npm run dev            # work on the site
npm run build          # reads the content, then writes finished pages to build/client
npm run serve          # view the finished pages at http://localhost:4173
npm test               # unit and form tests
npm run test:e2e       # browser tests of the public site, after a build (set CHROME_PATH to use an installed Chrome)
# Safari's engine, with the API and login emulator running: xvfb-run -a node e2e/webkit/check.mjs
npm run build:preview  # single-page review copy in build/preview
```

**Content.** `scripts/fetch-content.mjs` reads everything from the API once, before each build, into `content/live.json`. Without `VITE_API_URL` the site uses `content/sample.json`, so it can be tried on its own. The dashboard always needs the API and Firebase.

**Settings** are listed in `.env.example`. The build reads them from the environment, for example `set -a; . ./.env.local; set +a`.

`RELEASE=production npm run build` stops while temporary content is in use.

## Everything on one computer

Firebase's emulator stands in for real login, so no accounts are needed. In `backend`, with a PostgreSQL database ready:

```bash
export ENVIRONMENT=local DATABASE_URL=... FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 SITE_URL=http://localhost:4173
export CLOUDINARY_CLOUD_NAME=demo CLOUDINARY_API_KEY=1 CLOUDINARY_API_SECRET=x CLOUDFLARE_DEPLOY_HOOK_URL=http://localhost:4199/build
npx firebase-tools emulators:start --only auth --project demo-snf   # its own window. Needs Java
alembic upgrade head && python -m scripts.seed --publish
python -m scripts.create_admin --email owner@example.com --name "Test Owner"
python -m scripts.create_admin --email editor@example.com --name "Test Editor" --role editor
uvicorn tests.local_stack:app --port 8010
```

In `frontend`:

```bash
export VITE_API_URL=http://localhost:8010 VITE_CLOUDINARY_CLOUD_NAME=demo VITE_FIREBASE_API_KEY=demo VITE_FIREBASE_AUTH_DOMAIN=localhost
export VITE_FIREBASE_PROJECT_ID=demo-snf VITE_FIREBASE_EMULATOR=http://127.0.0.1:9099
npm run build && node e2e/full/hook.mjs &          # rebuilds the site when Publish is pressed
npx playwright test -c playwright.full.config.js   # dashboard tests. Start from a freshly seeded database
```
