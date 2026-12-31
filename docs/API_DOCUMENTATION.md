# API documentation

Contract for version 1, built in Phase 3. FastAPI's own page at `/docs` is generated from the code. If the two differ, that is a fault to fix.

- Base address: `/api/v1`
- Format: JSON, UTF-8. Times in UTC (ISO 8601). Money as strings, such as `"200.00"`.
- Admin endpoints need `Authorization: Bearer <Firebase ID token>`.
- Swagger is open locally and switched off in production.

## 1. Shared formats

**List response**
```json
{ "items": [], "page": 1, "page_size": 20, "total": 0 }
```
`page` starts at 1. `page_size` is 20 by default, 100 at most.

**Error response**
```json
{
  "error": {
    "code": "validation_error",
    "message": "Please check the highlighted fields.",
    "fields": { "phone": "invalid_phone" },
    "request_id": "b1f0..."
  }
}
```
`fields` holds codes, which the website translates into English or Marathi.

| Status | Code | Meaning |
|---|---|---|
| 400 | `bad_request` | Request cannot be read |
| 401 | `not_authenticated` | Token missing, invalid, expired or revoked |
| 403 | `not_authorised` | Logged in but not an active admin, or role too low |
| 404 | `not_found` | Missing, or not published |
| 409 | `conflict` | Duplicate slug, category still in use, edit out of date |
| 413 | `too_large` | Request too big |
| 422 | `validation_error` | A field is wrong |
| 429 | `rate_limited` | Too many requests. Includes `Retry-After` |
| 500 | `server_error` | Our fault. No internal details shown |
| 503 | `service_unavailable` | Database or outside service not answering |

## 2. Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/live` | Server is awake. No database call. Outside `/api/v1` |
| GET | `/health/ready` | Server and database work. Outside `/api/v1` |

## 3. Public endpoints

Used mainly by the build. They return only active or published items, in all languages.

| Method | Path | Query |
|---|---|---|
| GET | `/categories` | |
| GET | `/products` | `category`, `featured`, `in_stock`, `q`, `page`, `page_size` |
| GET | `/products/{slug}` | Includes variants, images, up to 4 related products |
| GET | `/services` | |
| GET | `/gallery` | `category`, `page`, `page_size` |
| GET | `/gallery-categories` | Only those that hold photos |
| GET | `/branches` | |
| GET | `/faqs` | `topic` |
| GET | `/testimonials` | |
| GET | `/posts` | `type`, `page`, `page_size` |
| GET | `/posts/{slug}` | |
| GET | `/pages/{page_key}` | |
| GET | `/settings` | Public settings only |
| POST | `/enquiries` | See below |

**GET `/products/gavran-eggs`** (example values)
```json
{
  "slug": "gavran-eggs",
  "category": { "slug": "gavran-eggs", "name": { "en": "Gavran eggs", "mr": "गावरान अंडी" } },
  "name": { "en": "Gavran eggs", "mr": "गावरान अंडी" },
  "short_description": { "en": "...", "mr": "..." },
  "description": { "en": "...", "mr": "..." },
  "specifications": [],
  "is_featured": true,
  "variants": [
    {
      "id": "0b7c...",
      "label": { "en": "Pack of 12", "mr": "१२ अंड्यांचा पॅक" },
      "unit": "pack",
      "unit_quantity": "12.00",
      "price": "200.00",
      "compare_at_price": null,
      "availability": "in_stock",
      "min_quantity": 1,
      "max_quantity": null
    }
  ],
  "images": [
    { "public_id": "snf/prod/products/eggs-12", "width": 1600, "height": 2000,
      "alt_text": { "en": "...", "mr": "..." }, "is_primary": true }
  ],
  "related": []
}
```

**POST `/enquiries`**
```json
{
  "type": "bulk_order",
  "name": "Test Customer",
  "phone": "9876543210",
  "email": null,
  "city": "Gulunche",
  "message": "Need 10 trays every week.",
  "product_slug": "gavran-eggs",
  "service_slug": null,
  "language": "en",
  "consent": true,
  "turnstile_token": "...",
  "website": ""
}
```
Response `201`:
```json
{ "reference": "NE-000123" }
```

| Field | Rule |
|---|---|
| name | 2 to 100 characters |
| phone | Indian mobile: 10 digits starting 6 to 9. `+91`, `0`, spaces and dashes are accepted and removed |
| email | Optional, valid format |
| message | 5 to 2000 characters. HTML is stored as plain text and never rendered |
| consent | Must be true |
| website | Hidden trap field. If filled, the reply looks normal and nothing is saved |

Limit: 5 per 10 minutes and 20 per day for each IP address.

## 4. Admin endpoints

All under `/admin`. "Editor" also includes owner.

**Session and dashboard**

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/admin/me` | Editor | Profile and role. Used after login |
| PATCH | `/admin/me` | Editor | Change display name |
| GET | `/admin/dashboard` | Editor | Counts, latest enquiries, unpublished changes |

**Products and categories**

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/admin/products` | Editor | All statuses. `status`, `category`, `q`, `page` |
| POST | `/admin/products` | Editor | Create as draft |
| GET, PATCH | `/admin/products/{id}` | Editor | Read, update |
| DELETE | `/admin/products/{id}` | Editor | Archive |
| POST | `/admin/products/{id}/variants` | Editor | Add option |
| PATCH, DELETE | `/admin/variants/{id}` | Editor | Change price or stock, remove |
| PATCH | `/admin/variants` | Editor | Quick price screen: saves many options at once, all or none |
| POST | `/admin/products/{id}/images` | Editor | Attach an uploaded photo |
| PATCH, DELETE | `/admin/product-images/{id}` | Editor | Text, order, main photo, remove |
| GET, POST | `/admin/categories` | Editor | List, create |
| PATCH, DELETE | `/admin/categories/{id}` | Editor | Update, delete if empty |

**Enquiries**

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/admin/enquiries` | Editor | `type`, `status`, `from`, `to`, `q`, `page` |
| GET, PATCH | `/admin/enquiries/{id}` | Editor | Read, change status or assignee |
| POST | `/admin/enquiries/{id}/notes` | Editor | Add note |
| DELETE | `/admin/enquiries/{id}` | Owner | Erase |
| GET | `/admin/enquiries/export.csv` | Owner | Download the filtered list. Cells starting with `= + - @` are escaped |

**Gallery and uploads**

| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/admin/uploads/signature` | Editor | Permission to upload one image |
| GET, POST | `/admin/gallery` | Editor | List, add |
| PATCH, DELETE | `/admin/gallery/{id}` | Editor | Update, delete |
| GET, POST | `/admin/gallery-categories` | Editor | List, create |
| PATCH, DELETE | `/admin/gallery-categories/{id}` | Editor | Update, delete if empty |

**Content.** Each of `services`, `branches`, `testimonials`, `faqs` and `posts` has the same set for editors: `GET` and `POST /admin/<name>`, `GET`, `PATCH` and `DELETE /admin/<name>/{id}`.

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/admin/pages/{page_key}` | Editor | Sections of a page |
| PUT | `/admin/pages/{page_key}/{section_key}` | Editor | Update one section |

Policy pages (`privacy`, `terms`, `refunds`) can be changed only by the owner.

**Settings, people and publishing**

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/admin/settings` | Editor | All settings |
| PUT | `/admin/settings/{key}` | Owner | Update one |
| GET, POST | `/admin/admins` | Owner | List, authorise a person |
| PATCH | `/admin/admins/{id}` | Owner | Role, active or not. The last active owner cannot be removed |
| GET | `/admin/audit-log` | Owner | Recent changes |
| POST | `/admin/publish` | Editor | Start a build. Refused with 409 if one started in the last 3 minutes |
| GET | `/admin/publish` | Editor | Changes that are not live yet, recent publishes and their status |

**Orders** endpoints are reserved at `/admin/orders` and not built in version 1.

**Edits by two people:** updates to anything that already exists send the `updated_at` they started from. If the item has changed since, the API returns 409 and nothing is overwritten.

## 5. Limits

| Endpoint group | Limit |
|---|---|
| Public GET | 120 a minute per IP. The build sends a key that skips this |
| POST `/enquiries` | 5 per 10 minutes, 20 per day per IP |
| Admin | 300 a minute per admin |
| Failed admin logins | 20 a minute per IP |
| Upload signature | 30 per 10 minutes per admin |
| Request body | 100 KB. Photos do not pass through the API |

## 6. Versioning

Adding fields does not change the version. Removing or renaming one needs `/api/v2`, unless the frontend is changed in the same release.
