# Admin dashboard workflow

Written for farm staff working mostly on a phone. Labels are plain, and every destructive action asks first.

## 1. Login

`/admin/login` → email and password → Overview. This address is not linked from the public site.

| Situation | Message |
|---|---|
| Server asleep | "Starting the server. This can take up to a minute." |
| Wrong details | "Email or password is not correct." |
| Not an admin | "This account does not have access. Ask the owner." |
| Session ended | Back to login, then return to the same page |

"Forgot password" sends Firebase's reset email.

## 2. Screens

| Menu | Editor | Owner |
|---|---|---|
| Overview | Yes | Yes |
| Enquiries | Yes | Yes, plus export and erase |
| Products, Categories | Yes | Yes |
| Gallery | Yes | Yes |
| Page text, Services, Training and blog, Questions, Customer words, Branches | Yes | Yes |
| Page text: Privacy, Terms, Refunds | Read only | Yes |
| Settings, People, Activity | | Yes |

Desktop has a side menu. Phones have a bottom bar with Overview, Enquiries, Products and More.

Leaving a screen with unsaved typing asks first. If someone else changed the same thing, the save is refused and their version can be loaded.

## 3. Save and publish

- **Save** stores a change. Nothing on the public site moves yet.
- A bar shows "3 changes not yet live", with the list and a **Publish** button.
- The list shows the newest 30 changes: who changed what, and when.
- After Publish: "Publishing. This usually takes a few minutes." Then "Live" or "Publishing failed. The current site is unchanged. Try again."
- "Live" is confirmed by reading a small version file that each build puts on the public site.
- Several people can save before one publishes. The free plan allows 500 publishes a month.

An urgent change, such as out of stock, follows the same steps. The team still confirms stock on WhatsApp before accepting an order.

## 4. Overview

- Total products and active products.
- Total enquiries, and new ones waiting.
- Five latest enquiries, with a call button.
- Needs attention: products without a photo, temporary photos in use, missing Marathi text, enquiries whose email notice failed, sample content still switched on.
- Changes not yet live.

Recent orders appear here only when order records are switched on.

## 5. Products

**Add**
The first save makes a draft. Options and photos are added after it.

1. Name in English and Marathi. The web address is suggested from the English name.
2. Category, short description, description.
3. Options: label, unit, price, availability, minimum quantity. At least one.
4. Photos: up to 8. Choose the main one, and write a short description of each.
5. Check "How it looks in the product list", then set the status to Active.
6. Publish.

**Quick price update.** One screen lists every option with its price and availability in editable rows, because this is the most frequent job. Save once for all rows.

**Rules**
- A product needs a name, one active option and one photo to become Active.
- An empty price shows "Ask for price".
- An "old price" asks: "Was this price really charged before?"
- Delete moves the product to Archived. It can be restored.
- A category that holds products cannot be deleted.

## 6. Enquiries

1. A new enquiry arrives, and an email goes to the notice address.
2. Open it: name, phone, type, product or service, message, language.
3. Tap Call or WhatsApp.
4. Add a note, such as "Wants 200 chicks in February".
5. Change the status: New → Contacted → Closed, or Spam.

Filters: type, status, date. Search: name, phone, reference number. An enquiry whose email notice failed is marked, so nothing depends on email alone.

## 7. Gallery

Choose a group → choose photos → each is made smaller, uploaded and kept hidden → write caption and description in both languages, tick "Shown on the site" → save. Making a photo smaller also removes hidden details such as where it was taken. Up and Down buttons change the order. Deleting a photo cannot be undone, and the screen says so. Temporary photos are ticked "Stand-in" with their source.

## 8. Content

| Area | Special rule |
|---|---|
| Home, About | Fixed sections with set fields. Staff change words and photos, not layout, so the design stays intact |
| Services | Needs "confirmed by" and date to become Active |
| Training | Needs reviewer's name and date to be published |
| Testimonials | Needs permission note and date to become Active |
| FAQ | Reorder and group by topic |
| Branches | Hidden until confirmed |
| Policies | Owner only |

English and Marathi boxes sit side by side on desktop and one above the other on a phone. Missing Marathi is marked, not blocked.

## 9. Settings (owner)

Business name and address, phones, WhatsApp number, email, hours, social links, map link, FSSAI number, enquiry notice address, default search title and description.

Changing the WhatsApp number opens a test chat and asks if it was the right one, because a wrong number loses every order.

**People:** add by email, choose Editor or Owner, remove access, give it back. The new person gets Firebase's email to set a password. The last owner cannot be removed.

**Activity:** who changed what and when.

## 10. Handover

A short guide in Marathi with screenshots is written in Phase 5: change a price, mark out of stock, add a photo, answer an enquiry, publish.
