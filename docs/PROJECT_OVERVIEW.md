# Project overview

## 1. The business

Nutri-Egg is the brand of Sandip Natural Farms Pvt. Ltd. (SNF), which runs a Gavran poultry business from Baragaon Nandur, Taluka Rahuri, Maharashtra. It sells chicken, eggs and chicks, and offers training and farm support to farmers. SNF Chicken Hub and SNF Egg Mart both describe themselves as initiatives of the same company, so the new site treats them as product lines under one parent brand.

**Audiences**

| Who | What they want | What the site gives them |
|---|---|---|
| Households | Chicken or eggs, price, delivery | Rate board, product page, WhatsApp order |
| Hotels, shops, caterers | Regular bulk supply | Bulk enquiry |
| Farmers buying chicks | Age, price, health, transport | Chick pages, enquiry |
| New poultry farmers | Training, setup help | Training and Services pages |
| Possible partners | Franchise or branch terms | Partner enquiry |

## 2. What the three sites do today

All three were read on 29 December 2026: main pages in a browser, and page text for the inner pages. The logged-in areas, the "Buy now" flow on SNF Chicken Hub and the order tracking form were **not** tested.

### Common to all three
Company name, two shared phone numbers, Marathi and English, about page, contact page, links to social media, an admin or customer login.

### Unique to each

| Site | Useful features to carry over | Problems to avoid |
|---|---|---|
| **sandipnaturalfarms.com** | Chick products by age, eight services, booking form with interest type, gallery with branches, Google map, order tracking by receipt number, Hindi | Training and Blog pages are empty. The logo links to the public admin login page. The footer phone link joins two numbers together, so tapping it cannot dial correctly. The gallery contains opening posters and no farm photographs. A product called "पक्षी" has no price or description. |
| **snfchickenhub.in** | Pack sizes, prices, search, English/Marathi switch, customer groups | The same product is listed 17 times with only the photo changed (11 for 1 kg, 6 for 2 kg). Privacy, terms and refund pages say the information has not been published yet. The contact page has no form. |
| **snfeggmart.in** | Careful, honest egg guide on storage and safety, nutrition tables, FAQ, franchise form, bulk supply | No prices. FAQ numbering skips 5, 6, 7 and 10. "100% pure" and "hygiene guarantee" have no support on the page. |

### Information that disagrees between the sites

| Fact | Seen as | Needed |
|---|---|---|
| Email | `info@sandipnaturalfarms.in` and `hello@snfeggmart.com`, while the sites are on `.com` and `.in` respectively | The address that is really read |
| Phone | 95793 82332 and 72196 87798 on all three. 93226 87798 only on the chicken and egg sites | Which numbers, and which is WhatsApp |
| Place name | Baragaon Nandur, Barargaon Nandur | Correct spelling |
| District | Ahmednagar on the sites, Ahilyanagar on the Branch 2 poster | Ahilyanagar is the [official name since October 2024](https://www.indiatvnews.com/maharashtra/ahmednagar-officially-called-which-district-eknath-shinde-cabinet-renamed-it-as-punyashlok-ahilyanagar-after-ahilyabai-holkar-latest-updates-2024-10-05-955607). The new site will use it |
| Egg price | ₹15 each on the farm site. Packs work out at ₹16.67 each (6 and 12) and ₹15 each (30) | Current rates |

### Prices found (to be confirmed before use)

| Product | Option | Price | Struck-out price shown |
|---|---|---|---|
| Gavran chicken | 1 kg | ₹699 | ₹799 |
| Gavran chicken | 2 kg | ₹1,299 | ₹1,499 |
| Gavran eggs | Pack of 6 | ₹100 | ₹120 |
| Gavran eggs | Pack of 12 | ₹200 | ₹240 |
| Gavran eggs | Pack of 30 | ₹450 | ₹600 |
| Gavran chick | 1 day old | ₹60 | none |
| Gavran chick | 15 days old | ₹100 | none |
| Gavran chick | 1 month old | ₹150 | none |

### Branches found on gallery posters (to be confirmed)

| Branch | Name | Place on poster |
|---|---|---|
| Main | Sandip Natural Farms | Baragaon Nandur, Rahuri (the poster shows only "main branch") |
| 2 | SNF Pure Gavran Poultry Farm | Gade Vasti, Malharwadi Road, Rahuri. Opening dated 1 September 2025 |
| 3 | Sarthak | Rajatakali, Malhar Vasti, Ghansawangi, Jalna |
| 4 | Tuljai | Bale toll naka, Barshi Road, Solapur |
| 5 | Pawar | Hanuman Nagar Tanda, behind K.K.M. College, Manwat, Parbhani |

## 3. Scope of version 1

**Included**
- Public site in English and Marathi: Home, About, Products, Product details, Services, Training, Gallery, Contact, FAQ, Partner with us, Privacy, Terms, Refund and cancellation.
- WhatsApp ordering and stored enquiries with email notice.
- Admin dashboard for products, enquiries, gallery, content and settings.

**Left out of version 1**
- Online payment, cart, customer accounts, order tracking, delivery management.
- Order records in the dashboard. The tables are designed but not switched on (decision D4).
- Blog as a menu item. It appears once three reviewed articles exist, because the current blog and training pages are empty.
- Hindi. The current farm site offers it. The design allows adding it as data, with no database change.

## 4. Decisions

**All six recommendations were approved on 29 December 2026.** Changing one means updating the files listed. Later that day the owner changed the brand name in D1 to **Nutri-Egg**. The SNF logo in D5 is therefore no longer used, and the domain is still open.

| # | Decision | Recommendation | Why | Files affected |
|---|---|---|---|---|
| **D1** | Brand and domain | Sandip Natural Farms as the one brand, on `sandipnaturalfarms.com`. Chicken Hub and Egg Mart become product lines, and their domains redirect to the matching pages after launch | It is the company's name and covers all the work. Keeping the old links working protects existing visitors | 2, 4, 6, 13 |
| **D2** | Frontend hosting | Cloudflare Pages, not Vercel | Vercel's free plan is for ["personal or non-commercial use"](https://vercel.com/legal/terms.md), and this is a business site | 7, 8, 13 |
| **D3** | Free backend that sleeps | Accept Render's free tier, and publish public pages as ready-made files so visitors never wait for it | Render's free service sleeps after 15 minutes and takes about a minute to wake. Admin login and the first enquiry after a quiet spell will still feel this delay | 3, 7, 8, 12 |
| **D4** | Order records | Version 1 sends the order to WhatsApp and stores nothing. Add order records later if staff want them | The site cannot know whether a customer pressed Send in WhatsApp, so automatic records would include orders that never happened | 3, 9, 12, 16 |
| **D5** | Colour change | Move from today's maroon and orange to forest green and cream, and keep the existing SNF logo unchanged | It follows your brief. Branch posters and boards will stay red until reprinted | 5, 6 |
| **D6** | Struck-out prices | Hide them unless the higher price was genuinely charged | Every chicken and egg item shows a discount today, and an "old" price that was never charged is a misleading claim | 6, 9 |

## 5. Information we need from the business

**Most useful to have early (temporary data stands in until then)**
1. A Nutri-Egg logo as SVG, AI, CDR or large transparent PNG, and which domain to use.
2. Farm photographs. See the shot list in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md). This has the largest effect on design quality.
3. Which services are really offered today, out of the eight listed on the current site.
4. How the birds are raised: free range or shed, feed, medicines, age at sale, breed.
5. The farm's story: founder's name and wording for it, year started, permission to use the founder's photo.
6. Correct phone numbers, WhatsApp number, email, address spelling, working hours.

**Needed before launch**

7. Current prices, and whether 1 kg means live weight or cleaned weight.
8. Delivery: areas, days, charges, minimum order, payment methods. The Egg Mart site currently promises same-day delivery and delivery across Maharashtra.
9. FSSAI registration or licence number. A regulator [advisory for online food sellers](https://en.vikaspedia.in/viewcontent/health/nutrition/advisory-for-e-commerce-food-business-operators-on-strengthening-food-safety-compliance?lgn=en) expects it to be shown. Ask your accountant or FSSAI how it applies to you.
10. A licence for selling poultry medicines, if they are sold. Selling veterinary medicines normally needs a drug licence, so the site will not list them until this is confirmed.
11. Refund, cancellation and dead-on-arrival rules for chicks.
12. Whether each branch is owned or a partner, and permission to list it.
13. Genuine customer testimonials with written permission. If there are none, the section stays hidden.
14. A person to check training and vaccination content, ideally a veterinarian.

**Needed for the move**

15. Who controls the three domains and their DNS. The farm site's footer names DarkPlus Technology Pvt. Ltd.
16. Whether the current sites hold orders or customer accounts that must be kept. The farm site has order tracking and Chicken Hub has a customer login.

### Temporary data used until the real information arrives

On 29 December 2026 you asked us to use temporary data for now. Missing information therefore no longer holds up design or development. It still holds up **launch**.

| Item | Temporary value | Replace with |
|---|---|---|
| Logo | The name Nutri-Egg set in the heading typeface | A Nutri-Egg logo as a vector or transparent PNG |
| Photos | Freely licensed photos, marked "stand-in", never captioned as our farm | Photos from the shot list |
| Prices | The current site prices in section 2, without struck-out prices | Confirmed prices |
| Phone and WhatsApp | +91 95793 82332, shown on all three sites and labelled WhatsApp on Egg Mart | Confirmed numbers |
| Email | `info@sandipnaturalfarms.in` | The address that is really read |
| Address | Baragaon Nandur, Taluka Rahuri, District Ahilyanagar, Maharashtra 413705 | Confirmed spelling |
| Working hours, delivery, refund and partner rules | Made-up examples that say "test" (चाचणी) | Real rules |
| Services | Training, consultancy, contract farming, chick supply, feed, equipment and expert support, each marked "Sample". Medicines and doctor support are left out | Confirmed list |
| How birds are raised, farm story, team | Example text that begins "Test text". No names | The farm's own account |
| Branches | "Test branch 1" and "Test branch 2" | Confirmed list |
| Other farm products | Hens, feed and compost, each marked "(test)" with made-up prices | Products you really sell, or remove them |
| Training guides | Four short guides on chicks, shed, feed and disease, marked as not yet reviewed | Text checked by a veterinarian |
| Dashboard enquiries | Eight from "Test customer 1" to "Test customer 8", all with the farm's own number | Removed with `python -m scripts.seed_test_enquiries --remove` |
| FSSAI number, testimonials, team names, figures, awards | **Left empty. Never invented**, even as samples | Real details only |

Rules: temporary items are marked in the data, the preview site shows a "Sample content" strip and is hidden from search engines, and the production build stops if any temporary item remains. The one exception is a general-scene stand-in photo that the owner has accepted.

## 6. Success measures

| Measure | Target |
|---|---|
| Customer journey | Home to a ready WhatsApp message in four taps or fewer |
| Enquiries | Every valid submission is stored, or the visitor is clearly told it was not |
| Speed | Budgets in [TESTING_STRATEGY.md](TESTING_STRATEGY.md) met on a mid-range Android phone |
| Independence | Staff can change a price and publish it without a developer |
| Honesty | No unconfirmed claim on the live site |
| Cost | ₹0 a month, excluding domain renewal |

## 7. Main risks

| Risk | Effect | Response |
|---|---|---|
| No real farm photos | Site looks generic | Licensed stand-ins now, marked and replaced after a photo day. The homepage design is checked again with the real photos |
| Free services change their limits | Site or admin stops | Limits recorded with dates in file 7, with an alternative for each |
| Backend asleep during an enquiry | Lost customer | Wake-up on first tap in the form, clear waiting message, WhatsApp fallback that keeps the typed text |
| Unsupported claims | Loss of trust, legal exposure | Claims register, nothing published until confirmed |
| Old domains lapse or redirect badly | Lost visitors | Redirect list tested before the old sites are switched off |
