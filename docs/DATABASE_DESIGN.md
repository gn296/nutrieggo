# Database design

Neon PostgreSQL is the only application database. Firebase holds login credentials, and Cloudinary holds image files.

## 1. Conventions

- Primary key: `id uuid`, default `gen_random_uuid()`.
- Every table has `created_at` and `updated_at` (`timestamptz`, UTC), unless noted.
- Text marked **i18n** is `jsonb` such as `{"en": "...", "mr": "..."}`, with a check that `en` exists and is not empty.
- Status fields are `text` with a check constraint, which is easier to extend than a PostgreSQL enum.
- Money is `numeric(10,2)` in rupees. Never floating point.
- `sort_order int default 0` where staff control the order.
- A **photo reference** is `{public_id, width, height, alt_text, is_stand_in}`. The size is read from Cloudinary, so pages do not jump while loading.
- Changes are made only through Alembic.

## 2. Changes from the suggested list

All 13 suggested tables are kept. Seven are added:

| Added | Why |
|---|---|
| `product_variants` | Eggs come in 6, 12 and 30, chicken in 1 kg and 2 kg. Each needs its own price and stock. Without this we would repeat today's 17 identical chicken listings |
| `enquiry_notes` | Several dated notes per enquiry, each with its author |
| `gallery_categories` | The brief asks for staff to manage them |
| `page_sections` | Homepage, About and policy text edited in the admin |
| `branches` | Five branches appear on the current site |
| `publish_events` | Shows what is waiting to go live and whether publishing worked |
| `audit_log` | Who changed what, needed once more than one person has access |

## 3. Diagram

```mermaid
erDiagram
  categories ||--o{ products : contains
  products ||--|{ product_variants : "sold as"
  products ||--o{ product_images : shows
  products ||--o{ enquiries : "asked about"
  services ||--o{ enquiries : "asked about"
  enquiries ||--o{ enquiry_notes : has
  admins ||--o{ enquiry_notes : writes
  admins ||--o{ publish_events : starts
  admins ||--o{ audit_log : causes
  gallery_categories ||--o{ gallery_images : groups
  branches ||--o{ gallery_images : "taken at"
  enquiries |o--o{ orders : "may become"
  orders ||--|{ order_items : contains
  product_variants ||--o{ order_items : "ordered as"
```

`testimonials`, `faqs`, `blog_posts`, `website_settings` and `page_sections` stand alone.

## 4. Tables

### admins
| Column | Type | Rules |
|---|---|---|
| firebase_uid | text | unique, not null |
| email | text | unique, not null, lower case |
| display_name | text | not null |
| role | text | `owner` or `editor` |
| is_active | boolean | default true |
| last_login_at | timestamptz | |

No password is stored here.

### categories
| Column | Type | Rules |
|---|---|---|
| slug | text | unique, lower case letters, digits and hyphens |
| name | i18n | not null |
| description | i18n | |
| image | jsonb | photo reference, see below |
| is_active | boolean | default true |
| sort_order | int | |

### products
| Column | Type | Rules |
|---|---|---|
| category_id | uuid | → categories, on delete restrict |
| slug | text | unique |
| name | i18n | not null |
| short_description, description | i18n | |
| specifications | jsonb | list of `{label: i18n, value: i18n}` |
| status | text | `draft`, `active`, `archived` |
| is_featured | boolean | default false. Featured products appear on the rate board |
| sort_order | int | |

### product_variants
| Column | Type | Rules |
|---|---|---|
| product_id | uuid | → products, on delete cascade |
| label | i18n | "Pack of 12", "1 kg", "15 days old" |
| unit | text | `kg`, `pack`, `bird`, `piece` |
| unit_quantity | numeric(10,2) | greater than 0. 12 for a pack of 12 |
| price | numeric(10,2) | 0 or more. Empty means "Ask for price" |
| compare_at_price | numeric(10,2) | must be above `price` |
| availability | text | `in_stock`, `limited`, `out_of_stock`, `on_request` |
| min_quantity | int | default 1, at least 1 |
| max_quantity | int | empty, or at least `min_quantity` |
| is_active | boolean | default true |
| sort_order | int | |

A product must have at least one active variant before it can be set to `active`. The service layer checks this.

### product_images
| Column | Type | Rules |
|---|---|---|
| product_id | uuid | → products, on delete cascade |
| public_id | text | Cloudinary ID, unique for real photos. A stand-in may serve two products |
| width, height | int | not null |
| alt_text | i18n | not null |
| is_primary | boolean | one per product, partial unique index |
| is_stand_in | boolean | default false, true for temporary photos |
| source_note | text | licence and link for a stand-in |
| sort_order | int | |

### enquiries
| Column | Type | Rules |
|---|---|---|
| reference_no | bigint | generated, unique. Shown as `NE-000123` |
| type | text | `general`, `product`, `bulk_order`, `chicks`, `service`, `training`, `partnership` |
| name | text | 2 to 100 characters |
| phone | text | stored as `+91XXXXXXXXXX` |
| email | text | optional |
| city | text | optional |
| message | text | 5 to 2000 characters |
| product_id, service_id | uuid | optional, on delete set null |
| language | text | `en` or `mr` |
| status | text | `new`, `contacted`, `closed`, `spam` |
| assigned_to | uuid | → admins, on delete set null |
| consent_at | timestamptz | when the privacy notice was accepted |
| closed_at | timestamptz | |
| email_sent_at | timestamptz | empty if the notice failed |
| erased_at | timestamptz | when personal details were removed after the keeping period |

The visitor's IP address is used for rate limiting in memory and is not stored.

### enquiry_notes
`enquiry_id` → enquiries (cascade), `admin_id` → admins (restrict), `body` text 1 to 2000 characters. No `updated_at`: notes are added, not edited.

### services
| Column | Type | Rules |
|---|---|---|
| slug | text | unique |
| name, summary, audience, description | i18n | name not null. `audience` is who the service is for |
| image | jsonb | photo reference |
| status | text | `draft`, `active`, `archived` |
| confirmed_by, confirmed_on | text, date | both required before `active` |
| sort_order | int | |

### gallery_categories
`slug` unique, `name` i18n, `sort_order`.

### gallery_images
`category_id` → gallery_categories (restrict), `branch_id` → branches (set null), `public_id` unique, `width`, `height`, `caption` i18n, `alt_text` i18n not null, `taken_on` date, `is_stand_in`, `source_note`, `is_active`, `sort_order`.

### branches
`branch_no` int unique, `name` i18n, `address` i18n, `district` text, `phones` text[], `map_url` text, `opened_on` date, `ownership` text (`owned`, `partner`), `status` (`draft`, `active`, `archived`), `sort_order`.

### testimonials
`customer_name`, `place`, `quote` i18n, `original_language`, `permission_note` text, `permission_on` date, `status` (`draft`, `active`, `archived`), `sort_order`. Both permission fields are required before `active`.

### faqs
`topic` (`orders`, `eggs`, `chicks`, `training`, `general`), `question` i18n, `answer` i18n, `is_active`, `sort_order`.

### blog_posts
One table serves both training guides and blog articles.

| Column | Type | Rules |
|---|---|---|
| post_type | text | `training` or `article` |
| slug | text | unique |
| title, excerpt, body | i18n | body is Markdown |
| topic | text | |
| cover | jsonb | photo reference |
| status | text | `draft`, `in_review`, `published`, `archived` |
| reviewed_by, reviewed_on | text, date | both required before a `training` post is published |
| published_at | timestamptz | |

### page_sections
`page_key` (`home`, `about`, `services`, `training`, `partner`, `privacy`, `terms`, `refunds`), `section_key`, `content` jsonb, `is_active`, `sort_order`. Unique on (`page_key`, `section_key`). Each section has its own Pydantic schema, so the JSON is always checked.

### website_settings
`key` text primary key, `value` jsonb, `is_public` boolean default false, `updated_by` → admins. Keys: `business`, `phones`, `whatsapp`, `email`, `address`, `hours`, `social_links`, `fssai`, `notification_email`, `seo_defaults`, `content_status` (says whether sample content is in use). Secrets never go here.

### publish_events
`admin_id` → admins, `status` (`requested`, `failed`, `live`), `change_count` int, `error` text, `content_read_at` (when the live build read the content), `finished_at`.

### audit_log
`admin_id` → admins, `action` text, `entity` text, `entity_id` text, `changed_fields` text[], `affects_site` boolean, `created_at`. Field names only, not values, so customer details are not copied here. No `updated_at`. The "changes not yet live" count is the number of `affects_site` entries since the last `live` publish read the content.

### orders and order_items (designed, not created in version 1)
**orders:** `order_no` generated, `enquiry_id` optional, `customer_name`, `phone`, `delivery_address`, `channel` (`whatsapp`, `phone`, `website`), `status` (`pending`, `confirmed`, `delivered`, `cancelled`), `payment_status` (`unpaid`, `paid`, `refunded`), `subtotal`, `delivery_charge`, `total`, `notes`, `created_by` → admins.

**order_items:** `order_id` (cascade), `variant_id` → product_variants (set null), `product_name`, `variant_label`, `unit_price`, `quantity` above 0, `line_total`. Name and price are copied in, so an old order stays correct when prices change.

If decision D4 changes, these are added to the first migration.

## 5. Indexes

Unique columns are indexed automatically. Also:

| Table | Index |
|---|---|
| products | (`category_id`, `status`, `sort_order`), and `is_featured` where status is `active` |
| product_variants | (`product_id`, `sort_order`) |
| product_images | `product_id` unique where `is_primary` |
| enquiries | (`status`, `created_at` descending), (`type`, `created_at` descending), `phone` |
| enquiry_notes | (`enquiry_id`, `created_at`) |
| gallery_images | (`category_id`, `is_active`, `sort_order`) |
| blog_posts | (`post_type`, `status`, `published_at` descending) |
| audit_log | (`created_at` descending) |

## 6. Deleting

| Item | What Delete does |
|---|---|
| Product, service, branch, testimonial, post | Moves to `archived`. Can be restored |
| Category | Refused while it holds products |
| Image | Removed from the database and Cloudinary. Asks first, cannot be undone |
| Enquiry | Owner only. Removes it and its notes. Asks first, cannot be undone |
| Admin | Deactivated, never removed, so history keeps its author |

## 7. Starting data

`seed.py` loads categories, gallery categories, and draft products from the table in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md). It also loads the sample services, questions, page texts and stand-in photos. Everything starts as `draft`. Staff check and activate each one. For local work, `--publish` shows it straight away, and refuses to run in production.

| Product | Variants |
|---|---|
| Gavran chicken | 1 kg, 2 kg |
| Gavran eggs | Pack of 6, 12, 30 |
| 1-day-old Gavran chicks | One, with a minimum quantity |
| 15-day-old Gavran chicks | One, with a minimum quantity |
| 1-month-old Gavran chicks | One, with a minimum quantity |

Chicks are separate products because care, photos and buyers differ by age.

## 8. Backup and retention

- Neon's free plan keeps 6 hours of history, which is not a backup. An encrypted dump runs weekly and before every migration. See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).
- Closed and spam enquiries: name, phone, email and message are erased 12 months after closing, unless you choose another period. A weekly GitHub Actions job does this, because the free backend is not awake on a schedule. The script exists. The weekly job is set up in Phase 6.
