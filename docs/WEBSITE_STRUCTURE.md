# Website structure

## 1. Sitemap

English pages sit at the root. Marathi pages have the same path under `/mr`. Each page tells search engines about its other language.

| Page | Path | Menu |
|---|---|---|
| Home | `/` | Logo |
| Products | `/products` | Main |
| Category | `/products/category/:slug` | From Products |
| Product details | `/products/:slug` | From Products |
| Services | `/services` | Main |
| Training | `/training` | Main |
| Training guide | `/training/:slug` | From Training |
| Gallery | `/gallery` | Main |
| About us | `/about` | Main |
| Contact | `/contact` | Main |
| FAQ | `/faq` | Footer |
| Partner with us | `/partner` | Footer |
| Blog, blog post | `/blog`, `/blog/:slug` | Hidden until three posts exist |
| Privacy | `/privacy` | Footer |
| Terms | `/terms` | Footer |
| Refund and cancellation | `/refunds` | Footer |
| Photo credits | `/credits` | Footer, while licensed photos are used |
| Not found | any other path | None |
| Admin | `/admin/*` | Never linked publicly, not indexed |

Categories at launch: `gavran-chicken`, `gavran-eggs`, `gavran-chicks`, `other-farm-products`. An empty category is hidden.

**Bulk orders** and **franchise** are enquiry types, not separate pages, because there is not enough confirmed content for a page each.

## 2. Navigation

- **Desktop:** logo, six links, language switch (`English | मराठी`), and one button: Order on WhatsApp.
- **Mobile:** logo, language switch, menu button. A bottom bar on product pages holds the price and order button.
- **Language switch** stays on the same page. If the browser prefers Marathi on a first visit, a small strip offers it. The site never switches by itself.
- **Footer:** contact details, product categories, company links, policies, social links, FSSAI number once confirmed.

## 3. Page sections

### Home
| # | Section | Content source | If empty |
|---|---|---|---|
| 1 | Header | settings | |
| 2 | Hero: one farm photograph, headline, one line, two buttons | page_sections | |
| 3 | Introduction, two or three sentences | page_sections | |
| 4 | What we sell and do: chicken, eggs, chicks, farmer support | categories | |
| 5 | **Rate board**: featured products with options and prices | products | Hidden |
| 6 | Why choose our farm: only confirmed points, with a photo as evidence | page_sections | Hidden |
| 7 | Services: up to four, as a text list | services | Hidden |
| 8 | **Growth line**: day-old chick to grown bird, showing how the farm works | page_sections | |
| 9 | Gallery preview | gallery_images | Hidden |
| 10 | Testimonials | testimonials | Hidden |
| 11 | Enquiry form | | |
| 12 | Contact and map link | settings | |
| 13 | Footer | settings | |

The rate board and growth line are described in [UI_UX_DESIGN_GUIDELINES.md](UI_UX_DESIGN_GUIDELINES.md).

### About us
Introduction, story, mission and vision, how we raise our birds, commitment to quality, team, branches with addresses, call to visit or call.

### Products
Title, category filter, "in stock only" switch, search, product list, bulk order strip. Filters are kept in the address so a filtered list can be shared.

### Product details
Photos, name, short description, option picker, quantity, estimated total, availability, WhatsApp button, enquiry link, specifications, storage or care notes, related products. For eggs, a link to the storage guide. For chicks, minimum quantity and transport notes when confirmed.

### Services
One row per confirmed service: name, who it is for, what is included, enquiry button. No prices unless supplied.

### Training
What training covers, how to ask for it, then the published guides by topic. The ten topics in the brief are the planned list. Each guide shows who reviewed it and when.

### Gallery
Category filter, photo grid, lightbox with caption, keyboard and swipe control. Categories: Farm, Gavran birds, Chicks, Eggs, Feeding and daily work, Branches, Events and training.

### Contact
Phone, WhatsApp, email, address, working hours, enquiry form, map. The Google map loads only when tapped, which keeps the page fast and avoids sending visitor data to Google by default.

### FAQ, Partner, policies
FAQ grouped by orders, eggs, chicks, training. The storage and safety answers build on the existing Egg Mart guide. Partner page has the partner enquiry form. Policies are plain text pages edited in the admin.

## 4. Address changes from the old sites

Launch redirects (301):

| Old | New |
|---|---|
| `sandipnaturalfarms.com/index` | `/` |
| `sandipnaturalfarms.com/book`, `/contact.php` | `/contact` |
| `sandipnaturalfarms.com/youtube` | YouTube channel |
| `snfchickenhub.in/` and `/products` | `/products/category/gavran-chicken` |
| `snfchickenhub.in/?info=...` | Matching page |
| `snfeggmart.in/` | `/mr/products/category/gavran-eggs` |
| `snfeggmart.in/guide.php`, `/nutrition.php` | `/mr/training/egg-guide` |
| `snfeggmart.in/faq.php` | `/mr/faq` |
| `snfeggmart.in/franchise.php` | `/mr/partner` |

A full list is made from the live sites just before launch.

## 5. Reusable components

| Group | Components |
|---|---|
| Layout | `Header`, `MobileMenu`, `Footer`, `PublicLayout`, `AdminLayout`, `Section`, `PageIntro` |
| Brand | `Logo`, `LanguageSwitch`, `WhatsAppButton` |
| Home | `Hero`, `RateBoard`, `GrowthLine`, `CategoryBand` |
| Products | `ProductCard`, `ProductFilters`, `OptionPicker`, `QuantityInput`, `ProductGallery`, `AvailabilityLabel`, `Price` |
| Content | `ServiceRow`, `GalleryGrid`, `Lightbox`, `TestimonialQuote`, `FaqList`, `BranchList`, `RichText` |
| Forms | `EnquiryForm`, `Field`, `Select`, `TextArea`, `FormMessage` |
| Feedback | `Loading`, `ErrorState`, `EmptyState`, `Toast`, `Modal`, `ConfirmDialog` |
| Media | `ResponsiveImage` |
| Admin | `RecordForm`, `Fields`, `EnquiryList`, `MoveButtons`, `PublishBar`. Forms are described in `config/admin.js`, so a new field is one line |

## 6. Frontend folders

```
frontend/src/
├── assets/        logo, icons
├── components/    public/  admin/  shared/
├── layouts/
├── pages/         public/  admin/
├── routes.js      route list
├── services/      API calls (Axios), WhatsApp link builder
├── hooks/
├── context/       admin session, toasts
├── locales/       en.json, mr.json (buttons and labels only)
├── utils/
├── styles/        Tailwind theme and fonts
└── config/
```

Admin code is loaded separately, so public visitors never download it.
