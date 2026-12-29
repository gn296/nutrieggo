# Authentication and security

## 1. Who can do what

| Action | Visitor | Editor | Owner |
|---|---|---|---|
| Browse, order on WhatsApp, enquire | Yes | Yes | Yes |
| Manage products, gallery, content, enquiries | | Yes | Yes |
| Publish the site | | Yes | Yes |
| Change settings, WhatsApp number, policies | | | Yes |
| Erase or export enquiries | | | Yes |
| Add or remove admins, read the audit log | | | Yes |

Customers never need an account in version 1.

## 2. Admin login

```mermaid
sequenceDiagram
  participant A as Admin
  participant W as Website
  participant F as Firebase
  participant P as API
  participant D as Database
  A->>W: Email and password
  W->>F: Sign in
  F-->>W: ID token (about 1 hour)
  W->>P: GET /admin/me with token
  P->>P: Check signature, project, expiry, revocation
  P->>D: Find active admin by firebase_uid
  P-->>W: Name and role, or 403
```

**Being logged in to Firebase is not enough.** Every admin request also needs an active row in `admins`. The role comes from the database, never from the browser. Hiding a button is for convenience, and the API makes the real decision.

### Adding an admin
1. The first owner is created by running `python -m scripts.create_admin` on a trusted computer.
2. Later, an owner enters an email address and role in the dashboard. The API creates the Firebase user without a password known to anyone, and the dashboard then asks Firebase to email a link to set one.
3. Removing an admin sets them inactive and cancels their Firebase sessions. The next request fails.

### Firebase settings
- Turn **off** "Enable create (sign-up)". Hiding the sign-up form is not enough, because Firebase's public key would still allow accounts to be created. Such an account would get 403 from us, but it should not exist.
- Turn on email enumeration protection, so the login form cannot reveal who has an account.
- Password rule: at least 12 characters.
- Authorised domains: only the live domain, plus localhost in the dev project.
- Email and password only at launch. Two-step login needs Firebase's upgraded Identity Platform, so it is reviewed later.
- Each person has their own account. No shared logins.

## 3. Secrets

| Variable | Where | Secret |
|---|---|---|
| `DATABASE_URL` | Render, GitHub Actions | Yes |
| `FIREBASE_SERVICE_ACCOUNT` | Render | Yes |
| `CLOUDINARY_API_SECRET`, `CLOUDINARY_API_KEY` | Render | Yes |
| `BREVO_API_KEY` | Render | Yes |
| `TURNSTILE_SECRET_KEY` | Render | Yes |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | Render | Yes. Anyone with it can start builds |
| `BUILD_API_KEY` | Render, Cloudflare build | Yes. Never given a `VITE_` name |
| `ALLOWED_ORIGINS`, `ENVIRONMENT`, `SITE_URL`, `CLIENT_IP_HEADER`, `EMAIL_SENDER`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_FOLDER` | Render | No |
| `MIGRATION_DATABASE_URL` | GitHub Actions | Yes. Neon's direct address |
| `VITE_API_URL`, `VITE_FIREBASE_*`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_TURNSTILE_SITE_KEY`, `VITE_SITE_URL` | Cloudflare | No. Visible to every visitor by design |

Anything starting with `VITE_` ends up in the public website, so a secret must never use that prefix. Firebase's web key is an identifier, not a password. The protection is the sign-up setting and our own check.

Secret scanning runs on every pull request. If a secret is ever committed, replace it at the provider. Deleting the commit is not enough.

## 4. Protection by risk

| Risk | Control |
|---|---|
| Fake admin | Token check plus `admins` table on every admin route. A test fails if any `/admin` route lacks the check |
| Form spam | Turnstile, hidden trap field, rate limits |
| Database injection | SQLAlchemy with bound parameters only |
| Script injection | React escapes text. Markdown is rendered with raw HTML off, and links limited to http, https, tel and mailto |
| Harmful uploads | Admin only, signed, one folder, JPEG, PNG, WebP or AVIF, 10 MB. SVG refused. Checked again before saving |
| Other websites calling the API | CORS allows only our domains, never `*`. Login uses a header, not cookies, so cross-site form tricks do not apply |
| Leaked errors | General message and request ID to the user, details only in the log |
| Password guessing | Firebase slows repeated attempts |
| Outdated packages | Dependabot, `npm audit`, `pip-audit` |
| Lost account | Two owners at all times, each with their own login |

**Rate limits and IP addresses.** Render sits in front of the API, so the visitor's address comes from a forwarded header that can be faked. `CLIENT_IP_HEADER` names the one header that is trusted. Automated tests show that a faked `X-Forwarded-For` does not get round the limit. **Render's documents do not say clearly which header a visitor cannot fake, so the right name (expected: `cf-connecting-ip`) must be proven on the first deployment.** In production the server refuses to start while this or any secret is missing. Counters live in memory and reset when the server restarts, which is acceptable because Turnstile is the main defence.

**If Turnstile cannot be reached,** the enquiry is refused with an offer to use WhatsApp.

### Response headers (Cloudflare `_headers` file)
- `Content-Security-Policy`: our own domain, plus only the API, Cloudinary, Firebase, Turnstile and Google Maps. The build writes it into each page with fingerprints of that page's own scripts, so no other inline script can run. Dashboard pages have a separate, narrower list.
- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`.
- `X-Robots-Tag: noindex` on `/admin/*`.

## 5. Customer data and privacy

India's Digital Personal Data Protection Rules were [notified on 14 November 2025 with an 18-month phased period](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655), so the main duties fall due around May 2027. We build for them now. This is a technical plan, not legal advice.

| Principle | What we do |
|---|---|
| Collect little | Name, phone and message. Email and city optional |
| Tell people | Short notice above the Send button: what is collected, why, how long it is kept, and how to have it removed |
| Consent | Unticked box, with the time recorded |
| Limit access | Admins only, export and erase by owners only |
| Limit time | Erased 12 months after closing |
| Removal requests | Owner erases the enquiry. Address given in the privacy policy |
| Breach | Steps below |

The current Chicken Hub policy pages are blank, so Privacy, Terms and Refund texts are needed before launch and should be checked by a lawyer or accountant.

## 6. If something goes wrong

1. Deactivate the affected admin and cancel sessions.
2. Replace the affected secrets.
3. Read the audit log and server logs.
4. If customer data was exposed, inform the people affected without delay, in plain language, and get advice on reporting.
5. Write down the cause and fix, and add a test.

## 7. Security check before launch

- [ ] Firebase sign-up is off, tested by trying to create an account through its API
- [ ] A Firebase user who is not an admin gets 403 on every admin route
- [ ] No secret in Git history or in the built website files
- [ ] Production CORS has no localhost
- [ ] Swagger is off in production
- [ ] Response headers present on the live site
- [ ] Two owners exist, and a restored backup has been tested
