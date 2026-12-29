# Deployment guide

**No accounts exist yet, so nothing here has run online.** Section 2 has been run. The test site's start command, settings, database steps and page serving (section 1a) were rehearsed on one computer, with Cloudflare's own local tool in place of Cloudflare. The GitHub jobs passed a syntax checker, but have not run on GitHub. Each step is checked and corrected the first time it is used.

## 1. Accounts

Create these with one business email that at least two people can recover. The business should own them, not a developer.

| Service | Note |
|---|---|
| GitHub | Private repository |
| Cloudflare | Also manages DNS if the domains move there |
| Render | Start without a card. Free services then stop at the limit instead of charging |
| Neon | No card needed |
| Firebase | Two projects: dev and prod, both on the free Spark plan |
| Cloudinary | Up to 3 users |
| Brevo | Verify the sender address |

Turn on two-step login for every one of these.

## 1a. The test site, start to finish

The test site uses `ENVIRONMENT=staging`. It has the same safety rules as the live site, but it may show sample content, and it can start without Cloudinary, Brevo and Turnstile. Until Turnstile is added, only the rate limits protect its form.

1. **GitHub.** A private repository holding `backend`, `frontend`, `docs`, `render.yaml` and `.github`.
2. **Neon.** Copy the connection address. Use the one *without* `-pooler` for GitHub, and the one *with* `-pooler` for Render.
3. **Firebase.** Project settings → Service accounts → Generate new private key. Keep the file only until step 6.
4. **GitHub secrets.** Settings → Secrets and variables → Actions. Add `TEST_DATABASE_URL`, `TEST_FIREBASE_SERVICE_ACCOUNT` (the key file's whole text), `OWNER_EMAIL` and `OWNER_NAME`.
5. **Fill the database.** Actions → Database → Run workflow, for the site `test`, three times: *update tables*, *load sample content*, *add first owner*.
6. **Render.** New → Blueprint → choose the repository. It reads `render.yaml` and asks for:

   | Value | What to enter |
   |---|---|
   | `SITE_URL` and `ALLOWED_ORIGINS` | The planned website address, such as `https://nutri-egg-test.pages.dev`, without a `/` at the end |
   | `DATABASE_URL` | Neon's `-pooler` address |
   | `FIREBASE_SERVICE_ACCOUNT` | The key file's whole text. Then delete the file |
   | `CLOUDINARY_…` | The three values from Cloudinary's API Keys page |

7. **Cloudflare Pages.** Section 7, with the project name used in step 6. If that name was taken, correct the two addresses in Render. Set `VITE_API_URL` to the Render address, `VITE_SITE_URL` to the website address, and `BUILD_API_KEY` to the value Render made. The three `VITE_FIREBASE_…` values come from Firebase → Project settings → Your apps → Web app. Leave `RELEASE` and `VITE_ALLOW_INDEXING` unset.
8. **Publish button.** Add the deploy hook to Render as `CLOUDFLARE_DEPLOY_HOOK_URL`.
9. **Firebase.** Authentication → Settings → Authorised domains: add the website address.
10. **Check it.** In `backend`: `python -m scripts.smoke --api <Render address> --site <website address>`. It changes nothing and needs no password. It also tries to fake visitor addresses, which proves or disproves `CLIENT_IP_HEADER=cf-connecting-ip`. That header is an assumption until then, because Render does not document it.

## 2. Local setup

Needs Node.js (current LTS), Python 3.13, and Git.

```bash
git clone <repository> && cd <repository>
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
alembic upgrade head
python -m scripts.seed --publish
uvicorn app.main:app --reload
```
On Windows, activate with `.venv\Scripts\activate`.

```bash
cd frontend && npm ci && npm run dev
```

The full list of environment variables is in [AUTHENTICATION_AND_SECURITY.md](AUTHENTICATION_AND_SECURITY.md).

## 3. Neon

1. Create project `nutri-egg-test` for the test site, and later `nutri-egg` for the live site. Region Singapore for both.
2. The test site can use the project's first user. The live site gets the separate users below.
3. Create three database users: `snf_migrate` (changes tables), `snf_app` (reads and writes rows), `snf_backup` (reads only).
4. Use the pooled address for the app, and the direct address for migrations and backups.

## 4. Firebase

1. Create `nutri-egg-test`, and later `nutri-egg`.
2. Authentication → turn on Email/Password.
3. Apply the settings listed under "Firebase settings" in the security document, including sign-up **off**.
4. Create a service account key and paste its text into Render as `FIREBASE_SERVICE_ACCOUNT`. Base64 works too. Delete the downloaded file.

## 5. Cloudinary

1. Folders `snf/dev` and `snf/prod`.
2. Allow signed uploads only. Remove unsigned upload presets.
3. Turn on strict transformations, and allow only the four widths in the architecture document.

## 6. Backend on Render

1. New Web Service from the repository, folder `backend`, plan Free, region Singapore if offered.
2. Build: `pip install -r requirements.txt`
3. Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Then prove `CLIENT_IP_HEADER`: send six enquiries from one phone with faked headers, and check that the sixth is refused while another connection still works.
4. Health check path: `/health/live`
5. Add environment variables, including `PYTHON_VERSION=3.13.18`. Without it, Render uses its own newer default, because `.python-version` only counts at the top of the repository.
6. Create the first owner from a trusted computer with production values: `python -m scripts.create_admin --email <address> --name "<name>"`

Migrations do not run in the start command, because the server restarts often on the free plan. A person starts them on GitHub: Actions → Database → *update tables*. For the live site this first makes an encrypted backup. GitHub's approval step is not available to private repositories on its free plan, so typing the site's name is the confirmation.

## 7. Frontend on Cloudflare Pages

1. Connect the repository, folder `frontend`.
2. Build: `npm run build`. Output folder: `build/client`.
3. Add the values listed in `frontend/.env.example` and `NODE_VERSION=22`. On the real site also set `VITE_ALLOW_INDEXING=true` and `RELEASE=production`, which stops the build while sample content is in use.
4. Settings → Builds → add a deploy hook for `main`. Put its address in Render as `CLOUDFLARE_DEPLOY_HOOK_URL`.
5. Protect preview addresses, and mark them not to be indexed.

## 8. Order of a release

1. Tests pass on the pull request.
2. Merge.
3. Backup and migration, if any. Migrations must work with both the old and the new code: add first, remove in a later release.
4. Backend deploys. Check `/health/ready`.
5. Frontend builds and deploys.
6. Run the smoke test in section 11.

## 9. Domain and redirects

1. Find out who controls each domain. Record current DNS, **including email (MX) records**, before touching anything.
2. Test the full site on its temporary Cloudflare address.
3. Lower the DNS waiting time a day before.
4. Point the chosen domain (`sandipnaturalfarms.com` until a Nutri-Egg domain is decided) to Cloudflare Pages.
5. Add the redirects from [WEBSITE_STRUCTURE.md](WEBSITE_STRUCTURE.md) for all three domains. `frontend/public/_redirects` already covers the old addresses on `sandipnaturalfarms.com`, except `/youtube`. The other two domains need redirect rules in Cloudflare.
6. Update CORS, Firebase authorised domains and Turnstile hostnames.
7. Submit the sitemap in Google Search Console.
8. Update links on Google Maps, Instagram, Facebook and YouTube.
9. Keep the old sites' files and data for at least three months.

**Before switching off the old sites,** decide what happens to their orders and customer accounts.

## 10. Backup and restore

- GitHub Actions runs weekly (`.github/workflows/weekly.yml`): `pg_dump`, encrypt, store. It also erases old customer details. It starts once `LIVE_DATABASE_URL` is saved as a secret, and `BACKUP_PUBLIC_KEY` and `WEEKLY_JOBS=on` as variables. The key is kept outside GitHub by two people. GitHub deletes stored files after a set time, so one copy a month is also saved elsewhere.
- **Restore:** create a new Neon branch, restore into it, check row counts, then switch `DATABASE_URL`. Practise once with the real accounts before launch. `backend/scripts/backup.sh` and `backend/scripts/restore.sh` do both. They need `age` and PostgreSQL's own tools, at Neon's version or newer. The restore script refuses a database that already has tables.
- Keep the original photos in a shared drive. Cloudinary is not the only copy.

**Going back:** Cloudflare and Render can each return to an earlier deploy from their dashboards. Database changes are reversed by a new migration, or by restoring.

## 11. Smoke test after each release

Run `python -m scripts.smoke --api <address> --site <address>`, with `--live` for the real site. Then check by hand:

- [ ] Home opens in English and Marathi
- [ ] A product page shows the right price
- [ ] The WhatsApp button opens the right number and message
- [ ] A test enquiry is saved and the email arrives, then the test is erased
- [ ] Admin login works, and an account that is not an admin is refused
- [ ] A small change can be saved and published
- [ ] An old address redirects correctly

## 12. Common problems

| Sign | Likely cause |
|---|---|
| First request takes a minute | Render was asleep. Expected |
| Build fails reading content | API did not wake in time. Publish again |
| Browser shows a CORS error | Domain missing from `ALLOWED_ORIGINS` |
| Login works but dashboard says no access | No active row in `admins` |
| No enquiry emails | Brevo sender not verified, or daily limit reached. Check the dashboard |
| Database errors late in the month | Neon hours or data used up. Check its usage page |
