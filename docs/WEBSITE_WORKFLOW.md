# Website workflow

## 1. Browsing and ordering

```mermaid
flowchart TD
  A[Home, Google or shared link] --> B[Rate board or Products page]
  B --> C[Product details]
  C --> D[Choose option: weight, pack or age]
  D --> E[Choose quantity]
  E --> F[Order on WhatsApp]
  F --> G[WhatsApp opens with the message written]
  G --> H[Customer presses Send]
  H --> I[Team confirms price, stock, delivery and payment]
  C --> J[Ask a question] --> K[Enquiry form]
```

1. The customer picks a category or searches by name. Filters: category and in stock.
2. The product page shows each option with its own price and availability.
3. Quantity starts at the option's minimum. Out-of-stock options cannot be ordered, but the enquiry button stays.
4. The total is shown as "Estimated total", because the team confirms the final amount.
5. "Order on WhatsApp" opens a link built in the browser. It works even when the backend is asleep.

### WhatsApp message

Link format: `https://wa.me/<number>?text=<encoded message>`. The number uses full international form with no plus sign, spaces or dashes, for example `919579382332`. The message is encoded with `encodeURIComponent`.

English:
```
Hello Nutri-Egg, I would like to order:

Product: Gavran Eggs
Option: Pack of 12
Quantity: 2
Price shown: ₹200 per pack
Estimated total: ₹400

Name:
Delivery area:

https://sandipnaturalfarms.com/products/gavran-eggs
```

Marathi:
```
नमस्कार न्यूट्री-एग, मला ऑर्डर द्यायची आहे:

उत्पादन: गावरान अंडी
पर्याय: १२ अंड्यांचा पॅक
संख्या: 2
दर: ₹200 प्रति पॅक
अंदाजे एकूण: ₹400

नाव:
डिलिव्हरीचा परिसर:

https://sandipnaturalfarms.com/mr/products/gavran-eggs
```

Example prices are those found on the current site. Marathi wording needs review by the team. The customer fills in name and area inside WhatsApp, so the site does not collect them for an order.

**Known limit:** the website cannot tell whether the customer pressed Send. We count clicks on the button, never "orders".

**On a computer without WhatsApp:** the page also shows the phone number and a "Copy order text" button.

## 2. Enquiries

Types: `general`, `product`, `bulk_order`, `chicks`, `service`, `training`, `partnership`. Links from other pages choose the type automatically, for example "Ask about training" opens the form with Training selected.

```mermaid
sequenceDiagram
  participant V as Visitor
  participant S as Website
  participant A as API
  participant D as Database
  participant E as Email
  V->>S: Taps the first field
  S->>A: GET /health/live (wakes the server)
  V->>S: Fills in and submits
  S->>S: Checks fields
  S->>A: POST /api/v1/enquiries
  A->>A: Rate limit, spam check, validation
  A->>D: Save
  A-->>S: Reference number
  S-->>V: Thank you, with reference
  A->>E: Notify the team (after saving)
```

| Situation | What the visitor sees |
|---|---|
| Wrong field | Message beside that field, in the current language |
| Takes over 5 seconds | "Still sending. This can take up to a minute." |
| Fails or passes 90 seconds | "We could not send this." The text stays in the form, with Try again and Send on WhatsApp |
| Email notice fails | Nothing. The enquiry is saved, and the dashboard shows it |

Status path for staff: `new` → `contacted` → `closed`, or `spam`. A closed enquiry can be reopened.

## 3. Farmer journey (services and training)

Services or Training page → read what is offered → "Ask about this" → enquiry with type and service filled in → team calls back. There is no date booking in version 1, because the current site lists no scheduled sessions.

## 4. Partner journey

Partner with us page → what Nutri-Egg looks for and offers (text needed from the business) → enquiry with city and message. No investment or income figures are published unless the business supplies and stands behind them.

## 5. Staff workflow

```mermaid
flowchart LR
  L[Log in] --> M[Edit product, photo or text] --> N[Save]
  N --> O["Banner: 3 unpublished changes"]
  O --> P[Publish] --> Q[Website is rebuilt] --> R[Live]
```

Saving stores the change. **Publish** puts it on the public site. This allows several edits to go live together. The reason is in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), and the screens are in [ADMIN_DASHBOARD_WORKFLOW.md](ADMIN_DASHBOARD_WORKFLOW.md).

Enquiries are different: they appear in the dashboard as soon as they are saved.

## 6. Later ordering steps

| Stage | Change for the customer | Change for staff |
|---|---|---|
| Now | WhatsApp order | Confirm by chat |
| Next | Same | Record confirmed orders in the dashboard |
| Then | Cart, still sent on WhatsApp | Multi-item orders |
| Later | Pay online, track order, optional account | Payment, delivery and stock tools |

Details in [FUTURE_IMPLEMENTATION.md](FUTURE_IMPLEMENTATION.md).
