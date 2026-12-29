# Future implementation

None of this is in version 1. Each item lists what should be true before starting, and what version 1 already prepares.

## 1. Suggested order

| # | Feature | Start when | Already prepared |
|---|---|---|---|
| 1 | Order records in the dashboard | Staff lose track of WhatsApp orders | Tables designed, address reserved |
| 2 | Hindi | Enquiries come from Hindi readers | Language stored as data |
| 3 | Always-on backend | The wait causes lost enquiries or staff complaints | Only a plan change |
| 4 | Cart, still sent on WhatsApp | Customers often order several products | Options have IDs, message builder is one file |
| 5 | Stock by batch, especially chicks | Order records are in steady use | Availability field per option |
| 6 | Online payment | Regular prepaid demand, refund policy ready | Order and payment status designed |
| 7 | Delivery areas and charges | Payment or cart is live | Delivery charge field |
| 8 | Order tracking | Orders and delivery are recorded | Order number |
| 9 | Customer accounts | Customers reorder often | Firebase can hold customers separately from admins |
| 10 | Automatic WhatsApp messages | Many orders a day | Outside services sit in their own folder |
| 11 | Reports | Six months of order records | Dated records |

The current farm site already has order tracking by receipt number. If customers use it, move items 1 and 8 up.

## 2. Notes on the larger items

### Online payment
- Indian gateways normally charge a percentage of each payment, and need business and bank documents. Compare current charges at that time.
- Card details never touch our server. The gateway's own page or window handles them.
- An order is paid only after the gateway's signed message is checked by the backend, never because the browser says so.
- Prices are read again from the database when the order is made.
- An always-on backend (item 3) is required first, because payment messages must not reach a sleeping server.

### Customer accounts
Firebase login by email or Google. Phone login by SMS is [billed on Firebase's paid plan](https://firebase.google.com/pricing?hl=EN). Customers get their own table, and are never stored in `admins`. Ordering without an account stays possible.

### Automatic WhatsApp messages
This needs the WhatsApp Business Platform, approved message templates, customer consent, and usually a charge per message. The free link used today cannot send messages by itself.

### Stock by batch
Chicks change age each day, so "15 days old" is a batch with a hatch date, not a fixed product. A `batches` table would hold hatch date, count, vaccinations given and reservations, and could move chicks between age groups.

### Training bookings
Sessions with date, place, seats and fee. Worth building once training runs on a regular calendar.

### Reports
Sales by product, branch and month, repeat customers, enquiries that became orders. CSV export first, charts later.

### Branches
If branches sell separately: orders by branch, staff limited to one branch, nearest branch shown to the customer.

## 3. Rules that protect these options

1. Prices and stock belong to the option (`product_variants`), not the product.
2. Order lines copy the name and price at the time of sale.
3. Roles are checked in one place, so adding one is a small change.
4. Outside services are reached only through `integrations/`.
5. The API is versioned from the first day.

## 4. Not recommended

- A mobile app. The website covers the same need, and an app adds cost and upkeep.
- A second database such as Firestore.
- Chatbots answering health or disease questions about birds.
- A countdown or "only 2 left" message, unless it comes from real stock.
