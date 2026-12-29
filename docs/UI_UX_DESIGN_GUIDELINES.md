# UI and UX design guidelines

## 1. The idea

**A working farm that publishes its rates openly.** Photographs carry the emotion, and plain, well-set information carries the trust. Two elements belong to this farm and give the site its character:

- **Rate board (दरफलक).** A deep green panel that lists today's products, options and prices in ruled rows, like the board at a village market. It replaces the usual row of identical product cards on the homepage.
- **Growth line.** A single horizontal line from egg, to day-old chick, to 15 days, to one month, to grown bird. Each point is a real photo at true relative size, linking to that product. It explains the business at a glance.

Everything else stays quiet so these two and the photographs stand out.

### What we take from the current sites, and what we leave

| Keep the function | Leave the look |
|---|---|
| Clear prices and pack sizes (Chicken Hub) | Maroon gradients, repeated identical cards |
| Close-up chick photo in the hero (farm site) | Text over a busy image, glass panels, rows of pill labels |
| Warm cream and calm tone, Marathi set large (Egg Mart) | Floating icons around the product |

## 2. Colour

The brief's palette is kept. Three darker shades are added because some suggested colours are too light for text. Contrast was calculated with the WCAG formula. Normal text needs 4.5, and large text and control outlines need 3.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `forest` | #244D35 | Buttons, links, headings, rate board | 8.79 on cream, 9.60 with white |
| `forest-deep` | #1A3827 | Footer, pressed buttons | 11.74 on cream |
| `leaf` | #6D984B | Decoration only: lines, markers | 3.08 on cream, **not for text** |
| `leaf-dark` | #4F7434 | "In stock" text, small green text | 4.96 on cream |
| `cream` | #F8F5EA | Page background | |
| `sand` | #EFE8D6 | Alternate band | Charcoal on it: 11.44 |
| `white` | #FFFFFF | Forms, admin panels | |
| `earth` | #8A6848 | Photo frames, large accents | 4.63 on cream |
| `earth-dark` | #76563A | Small captions and labels | 6.08 on cream |
| `marigold` | #DDAA45 | Prices on the rate board, focus on dark | 4.53 on forest, 1.94 on cream, **never text on cream** |
| `charcoal` | #292D29 | Body text | 12.81 on cream |
| `stone` | #5B615B | Secondary text | 5.82 on cream |
| `outline` | #8C8775 | Form field borders | 3.30 on cream |
| `brick` | #A5371F | Errors, out of stock | 6.08 on cream |

Balance per screen: about 70% cream and photographs, 20% forest, 10% everything else. Marigold appears in one place per screen. No gradients, except a plain dark fade under text on a photo when contrast needs it.

Colour never carries meaning alone. "Out of stock" is written, not just red.

## 3. Typography

Playfair Display and DM Sans have no Marathi letters, so Marathi needs its own pair. Each visitor downloads only the pair for their language.

| Role | English | Marathi |
|---|---|---|
| Headings | Playfair Display 600 | Tiro Devanagari Marathi 400 |
| Everything else | DM Sans 400, 500, 700 | Mukta 400, 700 |

All four use the SIL Open Font License and are served from our own site. Tiro has one weight, so Marathi headings must not be set bold, or the browser will draw a false bold.

| Style | Mobile | Desktop | Line height (English / Marathi) |
|---|---|---|---|
| Hero | 36 px | 60 px | 1.1 / 1.35 |
| Page title | 30 px | 44 px | 1.15 / 1.4 |
| Section title | 24 px | 32 px | 1.2 / 1.4 |
| Item title | 18 px | 20 px | 1.3 / 1.5 |
| Body | 17 px | 17 px | 1.6 / 1.75 |
| Small | 14 px | 14 px | 1.5 / 1.65 |

Rules:
- The serif is for the hero, page titles and section titles only. Product names, prices and buttons use the sans.
- Only the homepage uses the hero size.
- Text lines stay under about 68 characters.
- Sentence case everywhere. No all-capitals labels. Never add letter spacing to Marathi, because it breaks the joined headline.
- Prices use equal-width digits so columns line up. Both languages use 0 to 9 for prices and quantities.

## 4. Layout

| Item | Value |
|---|---|
| Content width | 1200 px, photos may run to the screen edge |
| Grid | 12 columns with 24 px gaps, 4 columns with 16 px gaps on mobile |
| Side margin | 20 px mobile, 40 px tablet, 64 px desktop |
| Spacing steps | 4, 8, 12, 16, 24, 32, 48, 64, 96 px |
| Between sections | 56 px mobile, 96 px desktop |
| Corners | 4 px on buttons and fields, 0 on photos and bands |
| Shadows | Only on menus and dialogs |

- Sections differ in structure: a full-width photo, a ruled table, an uneven two-column text, a line of stages. Two neighbouring sections never share a layout.
- Separate items with space and thin rules first. Use a bordered box only when an item is a self-contained object, such as a product in the catalogue.
- Left-align text. Centre only short dialogs.

### Homepage sketch, desktop

```
┌──────────────────────────────────────────────────────────┐
│ logo      Products Services Training Gallery About ...    │
├──────────────────────────────────────────────────────────┤
│  FULL-WIDTH FARM PHOTO, morning light                     │
│  Headline, two lines, lower left                          │
│  [See products]  Talk to us on WhatsApp                   │
├──────────────────────────────────────────────────────────┤
│  Short introduction (5 columns)      │ photo (7 columns)  │
├──────────────────────────────────────────────────────────┤
│ ▓ RATE BOARD, forest green ▓                              │
│ ▓ Gavran chicken     1 kg ₹___    2 kg ₹___      Order ▓  │
│ ▓ Gavran eggs        6 ₹__  12 ₹__  30 ₹__       Order ▓  │
│ ▓ Gavran chicks      1 day · 15 days · 1 month   Order ▓  │
├──────────────────────────────────────────────────────────┤
│  Services, text list (7)             │ tall photo (5)     │
├──────────────────────────────────────────────────────────┤
│  GROWTH LINE   o────────o──────────O───────────◯          │
└──────────────────────────────────────────────────────────┘
```

## 5. Main components

- **Primary button:** forest background, white text, at least 48 px high. One per section.
- **Secondary:** underlined text link in forest. Avoids two competing buttons.
- **WhatsApp button:** forest, with the WhatsApp mark and the words "Order on WhatsApp". WhatsApp's bright green with white text is hard to read, so it is used only in the mark.
- **Product card (catalogue):** 4:5 photo, name, options as text, "from ₹", availability. The whole card is one link.
- **Option picker:** visible buttons, not a dropdown, each showing its option and price.
- **Forms:** label always visible above the field, help text below, error in brick with words. Fields are 48 px high with 17 px text, so iPhones do not zoom in.
- **Lightbox:** closes with Escape and returns focus to the photo.
- **Icons:** only where they speed recognition: menu, close, phone, WhatsApp, arrows. Not beside every heading.

## 6. Photography on the page

Hero 16:9 on desktop and 4:5 on mobile, as separate crops, once there is a large farm photo. The temporary photos are only 1,024 px wide, so for now the hero is a green panel beside the photo. Products 4:5. Gallery keeps original proportions. No overlays or filters. Subject and light rules are in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md).

## 7. Motion

- Colour change on hover and press: 150 ms.
- Menu and dialog: 200 ms fade and short slide.
- The growth line draws once when first seen: 600 ms.
- Nothing else moves. No sliding carousels, no counters, no text appearing on scroll.
- With "reduce motion" set on the device, all of the above are off.

## 8. Responsive behaviour

| Width | Change |
|---|---|
| Under 640 px | One column. Rate board rows stack: product name, then options below. Growth line turns vertical. Order bar fixed at the bottom of product pages |
| 640 to 1023 px | Two columns, menu button stays |
| 1024 px and up | Full menu, 12 columns |

Test widths: 360, 390, 768, 1024, 1280 and 1440 px. Touch targets are at least 44 × 44 px. Marathi text runs longer and taller, so every component is checked in both languages.

## 9. Accessibility

Target: WCAG 2.2 level AA. Visible focus outline (3 px forest on light, marigold on dark), full keyboard use, correct heading order, a skip link, `lang` set to `en` or `mr`, written alt text for each photo in both languages, form errors announced to screen readers.

## 10. Words in the interface

- A button says what happens: "Send enquiry", "Order on WhatsApp", "Publish changes".
- Errors say what to do: "Enter a 10-digit mobile number."
- Empty states offer a next step: "No chicks available this week. Ask when the next batch is ready."

## 11. Check before approving a page

1. Could this page belong to any other farm? If yes, it needs more real content.
2. Is there one clear main action?
3. Do two neighbouring sections look alike?
4. Does it hold up in Marathi at 360 px wide?
5. Is every claim in the register marked confirmed?
