# UI and UX design guidelines

## 1. The idea

**A working farm that publishes its rates openly.** Photographs carry the emotion, and plain, well-set information carries the trust. Two elements belong to this farm and give the site its character:

- **Rate board (दरफलक).** A deep peacock panel that lists today's products, options and prices in ruled rows, like the board at a village market. It replaces the usual row of identical product cards on the homepage.
- **Growth line.** A single horizontal line from egg, to day-old chick, to 15 days, to one month, to grown bird. Each point is a real photo at true relative size, linking to that product. It explains the business at a glance.

Everything else stays quiet so these two and the photographs stand out.

### What we take from the current sites, and what we leave

| Keep the function | Leave the look |
|---|---|
| Clear prices and pack sizes (Chicken Hub) | Maroon gradients, repeated identical cards |
| Close-up chick photo in the hero (farm site) | Text over a busy image, glass panels, rows of pill labels |
| Warm cream and calm tone, Marathi set large (Egg Mart) | Floating icons around the product |

## 2. Colour

Changed on 31 December 2026 at the owner's request, from forest green and cream. The colours are egg yolk and peacock blue on a near-white ground. Contrast was calculated with the WCAG formula. Normal text needs 4.5, and control outlines need 3.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `yolk` | #FFC42E | Homepage top, active menu item, prices and buttons on dark | 8.42 with peacock-deep, **never text on a light ground** |
| `yolk-pale` | #FFF2CC | Page headings band, chosen option, service cards | 6.20 with stone |
| `peacock` | #0B5560 | Buttons, links, headings, rate board | 8.46 with white, 5.31 on yolk |
| `peacock-deep` | #06343D | Footer, text on yolk, pressed buttons | 13.01 on shell |
| `shell` | #FAFCFB | Page background, text on dark |  |
| `mist` | #E6F1F0 | Alternate band, form panels, filter buttons | 6.00 with stone |
| `white` | #FFFFFF | Header, forms, admin panels |  |
| `leaf` | #27693C | "In stock" text | 6.43 on shell |
| `amber` | #7A5000 | "Limited stock", small notes | 6.85 on shell |
| `charcoal` | #1B2B2E | Body text | 14.24 on shell |
| `stone` | #4B5D60 | Secondary text | 6.72 on shell |
| `outline` | #7A8B8E | Form field borders | 3.55 on white |
| `brick` | #B3261E | Errors, out of stock | 6.34 on shell |

No gradients. Colour never carries meaning alone. "Out of stock" is written, not just red.

## 3. Typography

| Role | English | Marathi |
|---|---|---|
| Headings, product names | Baloo 2, 700 | Baloo 2, 700 |
| Everything else | DM Sans 400 to 700 | Mukta 400, 700 |

Baloo 2 was drawn in India for both scripts, so both languages now share one heading style. All three use the SIL Open Font License and are served from our own site.

| Style | Mobile | Desktop | Line height (English / Marathi) |
|---|---|---|---|
| Hero | 38 px | 64 px | 1.05 / 1.25 |
| Page title | 32 px | 50 px | 1.1 / 1.35 |
| Section title | 26 px | 36 px | 1.15 / 1.35 |
| Item title | 20 px | 22 px | 1.2 / 1.35 |
| Body | 17 px | 17 px | 1.6 / 1.75 |

Rules:
- Prices and buttons use DM Sans. Prices use equal-width digits so columns line up. Both languages use 0 to 9.
- Only the homepage uses the hero size.
- Text lines stay under about 68 characters.
- Sentence case everywhere. Never add letter spacing to Marathi, because it breaks the joined headline.

## 4. Layout

| Item | Value |
|---|---|
| Content width | 1200 px, photos may run to the screen edge |
| Grid | 12 columns with 24 px gaps, 4 columns with 16 px gaps on mobile |
| Side margin | 20 px mobile, 40 px tablet, 64 px desktop |
| Spacing steps | 4, 8, 12, 16, 24, 32, 48, 64, 96 px |
| Between sections | 56 px mobile, 96 px desktop |
| Corners | Round buttons, 12 px on fields, 20 px on photos and cards, 0 on bands. The egg shape is for the homepage photo only |
| Shadows | Only on menus and dialogs |

- Sections differ in structure: a full-width photo, a ruled table, an uneven two-column text, a line of stages. Two neighbouring sections never share a layout.
- Separate items with space and thin rules first. Use a bordered box only when an item is a self-contained object, such as a product in the catalogue.
- Left-align text. Centre only short dialogs.

### Homepage order

1. Yolk panel: headline and buttons, with the photo in an egg shape
2. Short introduction, then product groups as photo cards
3. Rate board, in peacock
4. Why buy from us, beside a photo
5. Services as four cards, then the growth line and gallery
6. Contact details and enquiry form

## 5. Main components

- **Primary button:** peacock background, white text, at least 48 px high. One per section.
- **Secondary:** underlined text link in peacock. Avoids two competing buttons.
- **WhatsApp button:** peacock, with the WhatsApp mark and the words "Order on WhatsApp". WhatsApp's bright green with white text is hard to read, so it is used only in the mark.
- **Product card (catalogue):** square photo, name, options as text, "from ₹", availability. The whole card is one link.
- **Option picker:** visible buttons, not a dropdown, each showing its option and price.
- **Forms:** label always visible above the field, help text below, error in brick with words. Fields are 48 px high with 17 px text, so iPhones do not zoom in.
- **Lightbox:** closes with Escape and returns focus to the photo.
- **Icons:** only where they speed recognition: menu, close, phone, WhatsApp, arrows. Not beside every heading.

## 6. Photography on the page

Hero 16:9 on desktop and 4:5 on mobile, as separate crops, once there is a large farm photo. The temporary photos are only 1,024 px wide, so for now the hero is a yolk panel with the photo in an egg shape. Products square. Gallery keeps original proportions. No overlays or filters. Subject and light rules are in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md).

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

Target: WCAG 2.2 level AA. Visible focus outline (3 px peacock on light, yolk on dark), full keyboard use, correct heading order, a skip link, `lang` set to `en` or `mr`, written alt text for each photo in both languages, form errors announced to screen readers.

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
