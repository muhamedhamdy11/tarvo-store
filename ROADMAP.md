# TARVO — Deferred roadmap (remembered, not forgotten)

## 1) WhatsApp notifications TO customers (order shipped / delivered)
- Deferred by owner decision. Implement when starting: Meta WhatsApp Cloud API.
- Cost: Meta gives a free tier (1,000 service conversations/month at time of
  writing); beyond that, utility/authentication messages are billed per
  conversation at a low per-message rate for Egypt — no large fixed monthly
  fee. Exact current rates must be re-checked with Meta when we start.
- Needs: Meta app + business verification, a dedicated number, and approved
  template messages for proactive (outside-24h) notifications.
- Code hooks already exist: `lib/notifications/whatsapp.ts` (owner alerts).

## 2) Extra shipping statuses (out for delivery / failed / returned)
- Deferred until the courier company is chosen and contracted.
- Planned statuses: `out_for_delivery`, `delivery_failed`, `returned`.
- Will extend OrderStatus, the customer timeline, status emails, and the
  monthly accounting report (return reasons).

## 2b) Courier handoff & integration (ready before choosing a company)
- Built: bulk handoff panel in /admin/orders (select "being prepared"
  orders → handed to courier in one action, with carrier, per-order cost
  and optional tracking numbers), Excel handoff sheet download, and
  one-tap WhatsApp handoff message (number saved in the admin browser).
- API-ready: outbound webhook POSTs shipment JSON to COURIER_WEBHOOK_URL
  (see lib/courier); inbound POST /api/webhooks/courier accepts courier
  status updates (x-courier-secret header or Authorization: Bearer token) and
  syncs delivered/returned/in-transit back; `failed` records the attempt and
  notifies the owner without changing order status or reserved stock.
- When a company is chosen: set the three COURIER_* env vars (or keep
  using the sheet/WhatsApp channels — they work with zero integration).

## 3) Still external / later phases
- Real product photography (drop originals into `public/media/incoming/`).
- Paymob live payments (merchant keys).
- Custom domain `tarvo.store` + Resend domain verification so customer
  emails can send from a branded address.
- Order-edit for items is intentionally NOT allowed (financial integrity);
  customer contact/address/note editing exists in the admin order page.

## 3a) Deferred by owner decision (Dec 2026): self-service cancellation/refund
- Owner decided to postpone a fully self-service cancel/return/refund flow
  (automatic cancellation or refund without the owner) until after the first
  10 real orders, then decide based on actual customer need.
- What stays live meanwhile: the customer exchange/return request form on
  `/orders` (owner reviews and confirms every request from the dashboard);
  policies and tracking page already explain the 14-day exchange/return
  window. Do not remove or alter that flow.
- Revisit trigger: when 10 real orders are delivered, check how many
  cancellation/return requests came through WhatsApp or the request form.

## 4) Professional polish backlog (wow + repeat purchase) — prioritized
Status (Dec 2026): wishlist, recently viewed, restock alerts, model-fit
info, drop countdown, verified reviews + admin moderation, delivered care
journey and WhatsApp opt-in are implemented. Remaining in A: customer-photo
UGC wall (needs real customers/photos).

### Phase A — trust & conversion polish
- Customer photos wall (UGC try-on) + verified reviews with photos/ratings.
- Model fit info per product (height/size worn) + real garment measurements.
- Back-in-stock alerts (sold-out size → notify me by email/phone).
- Free-shipping progress bar in the cart (“X left for free shipping”).
- Drop page with countdown + notify-me for limited pieces.
- Wishlist + recently viewed (local, no account needed).
### Phase B — repeat purchase engine
- Referral: “invite a friend, both get 10%” codes tracked per customer.
- Post-delivery journey: garment care guide in tracking, exchange CTA,
  reorder in another colour, next-order code in the parcel (printed QR).
- WhatsApp opt-in at checkout for drops/restocks (consent checkbox).
- Repair service (“we repair your TARVO pieces”) as a brand moat.
### Phase C — content & brand depth
- Journal/editorial stories per drop; fabric-science page (why 240gsm etc.).
- Community color voting (customers pick the next colourway).
- Trust center: payment security, exchange guarantee, real business data.
### Phase D — ops intelligence
- Low-stock alerts, bestseller auto-badges, promo-code manager in catalog.
- Funnel analytics (view → add-to-cart → checkout) privacy-safe.

## 5) Dashboard full control (implemented Dec 2026)
- Categories CRUD (add/rename/reorder/hide/delete-empty) in /admin/catalog —
  shop filters update instantly; products keep a free-form category key.
- Promo manager in /admin/catalog — percent, min items, expiry, max uses,
  usage counter, pause/resume; cart + checkout read live values.
- Per-colour image URLs per product (PDP + thumbs) with preview.
- Orders search + status filter chips with counts in /admin/orders.
- Product + per-colour photo upload from the browser (Dec 2026): server-side
  size/type guards, browser-side resize to 1600px WebP (~300 KB), storage in a
  public Supabase Storage bucket (`media`, auto-created on first upload). No SQL
  needed. Local dev falls back to public/media/uploads.
- Two photos per colour shipped Dec 2026 (gallery + legacy colorImages fallback).
  Each colour supports up to 3 photos (`MAX_COLOR_PHOTOS`).
- Dashboard home at /admin (Dec 2026): four big cards (products, orders,
  accounting, reviews) with live numbers and one-tap access, quick-action
  pills, plus the same top navigation on every studio page. Login still lands
  on the page you opened; the home page is the natural start.
- Product editor rebuilt as four steps (basics → photos → colours & sizes →
  description): sticky save/cancel/delete bar, inline errors that jump to the
  first problem, auto slug from the English name, ID/slug/badge/model/drop
  folded into «بيانات متقدمة», and an unsaved-changes guard. The colour code
  text box is hidden behind a small advanced toggle — the colour picker is the
  default. Empty translations fall back to the other language site-wide.
- Categories & discount codes simplified (Dec 2026): the category key box is
  gone (auto-generated from the English name, `cat-XXXX` fallback; Arabic name
  is the only requirement), hide/show in plain words, move up/down arrows.
  Promos ask for code + percent only up front, with min-items/expiry/max-uses
  folded into «شروط إضافية», a live plain-language summary («خصم 20% · لو الطلب
  3 قطع أو أكتر»), copy-code and suggest-a-code buttons, and expired/used-up
  status. Every change saves itself; unsaved edits in one panel now survive
  saves in the other (guard + persist-from-saved-rows fixes).
- Deferred (owner decision, Dec 2026): fabric/quality claims in the seed copy
  (100% long-staple Egyptian cotton, 100% merino, vegetable-tanned leather,
  "40 km radius", "0% plastic") are placeholder experiment text. Revisit and
  confirm each claim with suppliers when the real products and photography
  land — do not treat the current wording as approved launch copy.
- Hydration mismatch (#418) fixed (Dec 2026): dated delivery estimates on
  the PDP and cart drawer now render after mount (SSG pages are prerendered
  at build time, so build-date text mismatched visit-date text), and the
  restock-notify contact loads in an effect instead of a useState
  initializer reading localStorage during first render. Branded error
  boundaries (app/error.tsx + app/global-error.tsx) added Dec 2026 and
  verified live with a temporary throwing route (removed after the test).
- Still later: inventory counts per size, sales-based bestseller badges.

## 6) Launch order (owner plan, Dec 2026)
> **Superseded Dec 2026:** delivery promise is now 3–5 working days
> nationwide (Cairo & Giza 1–3), no "before 2pm" promise, no express
> shipping and no free-shipping threshold; returns stay 14 days (refund
> within 14 days, return shipping deducted), first exchange free within
> 14 days, later exchanges pay `exchangeFee` set by the owner in the
> dashboard (default 60 EGP); payments are cash on delivery + mobile
> wallet only (no card; Stripe removed) and TAVI/FAQs/policies all read
> these live settings. No GCC/"الخليج" plans in site copy.

1. Paperwork & suppliers first (owner), with lawyer review of the 60 EGP
   return-shipping deduction and accountant confirmation of the online-sale
   registration timeline.
2. Site error fixes (done Dec 2026): refund wording now "within 7 days at
   the latest" (Law 181 per owner note) in policies + FAQ + success page;
   first-exchange-free wording unified everywhere; packing/delivery
   sentences unified (same-day before 2pm Sun–Thu, Fri/Sat → Sunday morning,
   delivery 2–4 working days); express fee single-sourced as
   `BRAND.expressFee` (120 EGP) and published in policy cost + FAQ; support
   hours aligned (WhatsApp Sun–Thu 10–18); overshirt fit advice aligned with
   the FAQ rule; colour-count grammar fixed (لون واحد/لونان/ألوان);
   positional index removed from product visual meta (stable D-001 code);
   footer "Size guide" now opens a real /size-guide page; orders page title
   de-duplicated; home category rail mirrors the real dashboard categories
   (no duplicate targets); seed fake discount (compareAt) and the month-end
   countdown removed until real drop dates/prices exist. Complete-look
   pricing was already clarified in the previous commit.
3. Real products intake per piece (owner supplies): stable code, price,
   cost, stock counts per size + colour (feature built Dec 2026: entered
   per colour in the editor, untracked by default, enforced on the PDP and
   server-side at checkout, with low-stock alerts on the studio home and
   catalog badges), 4–6 real
   photos, centimetre measurements taken from the garment itself, and
   supplier-confirmed fabric/care. Start with a few pieces that can really
   be supplied. Fabric claims stay placeholder until then.
4. Payment gateway (owner to confirm Paymob vs Kashier onboarding —
   commercial registry / tax card / bank account requirements differ by
   source; ask sales directly): secret keys server-only, prices/discount/
   shipping recomputed server-side, "paid" only after a signature-verified
   webhook, test matrix (success/decline/duplicate/interrupted/refund/
   last-piece race) before go-live. Dashboard currently single-password;
   role permissions later.
5. Finally 10 test orders from a real phone (cart, checkout, search,
   wishlist, EN version, mobile layout still to be re-checked then).
- Security foundation (Dec 2026): response security headers (nosniff, frame
  deny, referrer/permissions policies, HSTS); admin session tokens now carry
  a server-checked 7-day expiry; login rate limit counts failures only and
  prunes expired buckets instead of clearing all; one-click catalog backup
  download in /admin/catalog plus restore-from-backup upload (drilled live
  Dec 2026: download → mutate price → restore from file → verified). Public-API rate limits were verified to exist
  per route (checkout 12/10min, lookup/contact/reviews/restock/newsletter
 similar windows, all returning 429 code "rate"). Checkout is now idempotent
  (Dec 2026): the browser sends an Idempotency-Key per exact basket+buyer
  attempt, the server dedupes by key under a per-key lock before creating
  the order, incrementing promo usage or sending emails; the exchange fee is
  single-sourced from settings.exchangeFee (default BRAND.exchangeFee 75 EGP)
  on server and client. Full
  customer-to-dashboard order drill (Dec 2026): PDP → bag → 3-step checkout
  → discount code → cash on delivery → success page → order appeared in
  /admin/orders → status moved to processing → customer tracking showed the
  new stage immediately; the per-order profit card and the monthly
  accounting both counted the order. Fixed during the drill: COD orders were
  being marked demo while PAYMENT_MODE=demo (customers saw a “demo order”
  note and accounting excluded them). COD is now always a real order
  (paymentStatus/mode “cod”); legacy simulated card/wallet orders stay demo.
  Order lifecycle drill (Dec 2026): packed → bulk courier handoff (carrier,
  per-order cost, tracking number, Excel/WhatsApp handoff sheet) → shipped →
  delivered → COD collection into the treasury → cancellation; customer
  tracking showed every stage instantly with carrier, tracking number and
  history timestamps. Exchange requests and separate return requests (new
  “return” kind on the same form, no size needed) land in the studio bell and
  the monthly report/Excel as exchanges and returns. Fixed a collections bug
  found in the drill: the “all months” view summed every order's total as
  collected cash even when collectedAt was empty (drill showed 1550 instead
  of 775); collections now require an actual collectedAt. Discount-code drill:
  created a 20% code in the dashboard → 138 EGP off at checkout → paused
  (checkout rejected it with the Arabic error) → resumed → deleted, all
  verified live. Export drill (Dec 2026): the accounting Excel and the orders
  CSV were downloaded and opened as files — every sheet matched the on-screen
  figures (revenue 621, collected 706 = treasury 706, exchanges 1, returns 1,
  cancelled 1, delivered 1), Arabic text was intact in both, the CSV carries a
  UTF-8 BOM so Excel opens it correctly, and the customer “last order” cell now
  reads as a clean timestamp instead of raw ISO. Copy & naming pass (Dec
  2026): full Arabic review of storefront + dashboard — everyday Egyptian
  wording replacing literal/MSA phrasing; product names are descriptive
  phrases (تيشيرت قطن ثقيل بياقة مستديرة…), colour names use standard market
  terms (أوف وايت / بيج / رمادي غامق / بني فاتح / كريمي — no عاجي/رملي/جملي),
  categories ملابس خارجية/علوية/سفلية, drop badge without city, صنع في مصر.
  Free-shipping messaging and threshold REMOVED (deferred until courier rates
  are real): top bar, PDP line, cart progress and checkout summary no longer
  mention it; shipping is the flat fee on client + server + policy text. PDP
  buy box restacked (quantity + add-to-bag + wishlist in one row, buy-now full
  width below) and the WhatsApp help pill is now an icon-only circle that no
  longer overlaps the buy box. Fixed-amount promo codes added (dashboard
  toggle نسبة % / مبلغ ثابت, amount wins, capped at subtotal, shared
  promoAmount() helper keeps cart and server totals identical; drill: QA100 →
  100 EGP off, total 675, then deleted). Health endpoint /api/health (liveness
  + config booleans, no secrets) for external monitoring. Load smoke test
  (local single server): 48 concurrent page GETs all 200, 12 concurrent
  checkouts 11×200 + 1 rate-limited 429 by design, same-idempotency-key burst
  deduped to one order, totals exact. TAVI assistant (Dec 2026): official
  identity adopted — TAVI, your personal style companion (Smart & Friendly,
  Egyptian Arabic + English, geometric-T avatar, welcome teaser + floating
  chat). Phase 1 built and drilled live on real catalog data at zero external
  cost (deterministic brain in lib/assistant/brain.ts): greeting + quick
  chips, new-arrivals cards, outfit suggestion with add-whole-set
  (COMPLETE_LOOKS), style finder (calm/bold → picks), price/colour/stock/
  fabric answers from the live catalog incl. budget filtering, size help
  (height+weight → estimate + guide link), shipping/returns/payment answers,
  welcome-code sharing (FIRSTTIME only, read from live promos), secure
  in-chat order tracking (order id → mobile/email → verified summary),
  WhatsApp human handoff; product cards show real images/prices with view +
  quick-add (recommended size) wired to the cart. Verified flows: greeting,
  الجديد cards, outfit add-all (cart 2→6), tracking summary 775 EGP. Phase
  2/3 per owner spec: LLM brain swap once a paid key is budgeted (widget/
  brain split is designed for it — prices/sizes/stock always from data, never
  invented), consented preference memory, and an admin conversations/
  analytics section. Upload auto-compression (Dec 2026): dashboard images are
  capped at 1920px and re-encoded (JPEG/WebP q85; PNG/AVIF resize-only, GIF
  untouched, graceful fallback) server-side via sharp before storage — drill
  measured a 2400px JPEG 753KB → 120KB (−84% at the initial 1600px/q80;
  raised to 1920px/q85 so stored images stay ~2.7× the largest storefront
  display size and never upscale/pixelate) and a noisy PNG 4.36MB → 2.07MB;
  sharp promoted to a direct dependency, production audit still 0. Scale
  hardening (Dec 2026): catalog reads moved behind Next Data Cache with
  tag invalidation on every save (one Supabase read per edit, not per
  pageview — protects the 5GB free egress), and the TAVI log switched to
  append-only rows (no read-modify-write amplification under chat volume).
  PDP image
  click now opens a fullscreen lightbox (Esc/backdrop/X close, arrows when a
  colour has multiple photos). Marketing pass (Dec 2026): UTM-tagged share
  links (whatsapp/facebook), approved-review aggregates on cards + PDP chip
  (layout-level, empty state hidden), add_to_cart tracking completed on PDP/
  cards/TAVI, and a TAVI conversation log with admin viewer (identifier
  turns never logged; needs the tavi_log table from schema.sql in
  production). Brain matching hardened during drills (Arabic ال-stripping +
  substring overlap, price intent outranks fabric). Update
  (Dec 2026): catalog reads are deduped per request (React cache), the
  sitemap includes /size-guide, production dependencies audit clean
  (patched sharp/tar + postcss override to 8.5.35 instead of a forced Next
  major upgrade; one high `tar` advisory remains in dev-only tooling).
  PDP edits from the dashboard were verified to reflect immediately. Cart
  drawer and PDP sticky bar use `inert` when closed (no focusable elements
  inside aria-hidden subtrees). Muted-text contrast floor raised sitewide
  (bone/paper opacities below 50% → 55–70%, same hues/hierarchy), taking the
  PDP Lighthouse accessibility score to 100 with no layout or identity change.
  Mobile audit (Dec 2026): no horizontal overflow on key pages at narrow
  widths (wide tables scroll inside their containers); quantity stepper
  buttons raised to 40px touch targets in PDP + cart drawer.
  Performance/ISR pass (Dec 2026): public routes no longer read cookies() on
  the server, so home/shop/PDP/policies/FAQ/about/size-guide are static or
  ISR (5-minute revalidate; admin catalog/review saves also purge their cache
  tags). Arabic is the static default and LangProvider applies the saved
  EN/AR preference on the client. `/shop` filter params are read client-side.
  SEO: canonicals + default OG image on public pages, FAQPage/BreadcrumbList
  JSON-LD, `/cart` noindex. Promo codes are no longer serialised into page
  HTML/RSC; the client loads active codes from `/api/promos` after hydration,
  and all three seed codes were paused (Dec 2026 owner decision: live codes
  were all 10% with no expiry/cap and SET15's name didn't match its value).
  CSP is enforced (not report-only); legacy CSP bell notifications were
  cleared via DELETE /api/admin/notifications?type=csp and CSP reports go to
  the audit log only. TAVI free answers expanded (address change/cancel,
  late delivery, complaints, policies, care, wallet number/account name).
  CI workflow added (type-check + production build, no secrets).
  Remaining planned: broader ISR tuning if traffic demands it, and real
  product/cost/stock/legal data before launch.

## Pending owner-supplied data (remembered — Dec 2026, owner to provide later)
- Per-product cost price (costPrice) for profit accounting.
- Real per-variant stock (colour × size quantities).
- Garment measurements per product (chest/length/sleeve; waist/hip/inseam…)
  + a how-to-measure photo; replaces the placeholder size chart. The fit
  finder (Dec 2026) reads the dashboard size tables, so real numbers upgrade
  its suggestion too — fill SIZE-MEASUREMENTS-TEMPLATE.md and enter them in
  الداشبورد ← الإعدادات ← دليل المقاسات.
- Verified fabric specs from the supplier: composition %, GSM, care.
- Real product photography per colour (front/back/side/on-model/fabric/logo
  detail) — replaces placeholder imagery sitewide.
- Legal business name + address for policies/footer.
- Courier company + real rates/schedule (replaces placeholder delivery times).
- Wallet account-holder name: CONFIRMED "Mohamed Hamdy" (Dec 2026); manual
  Etisalat Cash wallet enabled at checkout with number 01104436579.
- Custom domain purchase + Resend verification (real customer email).
- Paymob merchant documents/keys when online wallet launches.
- Product names (Dec 2026, big-brand pattern — Arabic includes "TARVO" so
  searches for "هودي"/"سويتشيرت" surface the brand; slugs unchanged):
  هودي TARVO الأساسي / Essential Hoodie، سويتشيرت TARVO نص سوستة / Half-Zip
  Sweatshirt، سويتشيرت TARVO كرو نك / Crewneck Sweatshirt، بنطلون TARVO سويت
  واسع / Wide-Leg Sweatpants. Fit copy keeps "قصة متوازنة" in the
  subtitle/description, not in the name. Logo placement copy stays generic
  until real photos land, then pin placement in copy + imagery together.
- Gender filters: left as-is by owner decision — all pieces are unisex, so
  showing them under Men and Women is correct until a gender-specific piece
  exists.

## Design/UX polish backlog (owner-requested wow pass — Dec 2026)
Tier 1 (code-only, do next): colour dots + availability on product cards,
quick-buy (size picker) from the card, shipping/arrival trust line under the
PDP buy buttons, contextual TAVI (size help on PDP, complete-the-set in bag),
unify Arabic display typeface for big headlines, lighten grain overlay on
mobile, 44px touch targets, enable Vercel Speed Insights (free), LCP/image
weights review, FAQ schema for the home FAQ section.
Tier 2 (when real data/photos arrive): full per-colour galleries, per-product
size tables, verified fabric/GSM specs, lifestyle hero imagery, brand
manifesto block on the home page.
Tier 3 (after first sales): photo reviews, abandoned-cart follow-up,
loyalty. Explicitly NOT planned (owner decisions): heavy 3D/animation,
full redesign, blanket discounts, paid ads before visual consistency.

## Wave 2 backlog (Dec 2026 — next improvements after the Tier 1 pass)
Code-only now (free): shop colour filter (shared black/grey-melange/cream
palette); live delivery-date estimate in the PDP trust line
(deliveryEstimate instead of the static range); PDP "what's my size?"
button opening TAVI pre-seeded into the size flow; reorder from the
tracking page for delivered orders; wishlist to WhatsApp message; mobile
sticky checkout bar (total + continue); popular-search chips in the search
overlay; low-stock urgency badge when tracked stock is low (activates with
owner stock data); lazy-load the TAVI widget (dynamic import) to cut
initial JS; focus-trap audit for modal/drawer/search; admin customers page
derived from orders (group by phone/email: orders, spend, last order) +
product/colour sales breakdown in accounting; recently-viewed rail on the
home page. Already present (do not rebuild): CompleteLook add-all,
Standard manifesto section, PDP gallery priority, Arabic Kufi display type,
hero fetchPriority.
Needs owner data (already pending above): real photos, GSM/composition,
per-product measurements, cost prices, per-variant stock.
Needs owner free accounts/actions: Google Search Console, Sentry free-tier
DSN, newsletter sink (Resend Audience or a webhook URL) to re-enable the
signup form.
Later (paid/decisions): WhatsApp Cloud API customer notifications, Paymob
keys, photo reviews upload, loyalty rules, PWA offline, customer accounts.

## Launch audit (Dec 2026)
- Crawled all public routes from the sitemap plus orders/wishlist/checkout/about/size-guide:
  every page 200 (404 page 404), no broken internal links, all /media assets
  resolve, title/description/canonical/OG on every page, JSON-LD parses,
  0 console errors in the browser, and CSP/HSTS/frame-deny headers verified.
- English mode swept on home/shop/PDP/FAQ/shipping policy/size guide: no
  untranslated strings; the English dictionary contains no Arabic.
- Fixed: the skip link now follows the language toggle; the 404 page has its
  own title ("?????? ??? ??????") + noindex instead of the home title.
- Pending: full order-flow test (needs a short unpause), and a Lighthouse/PSI
  run (Google's PSI quota was exhausted that day; warm-cache local numbers:
  LCP ~0.7s, CLS 0, TTFB ~0.4s, shared JS 164 kB).
- Fixed (Dec 2026): the page-transition transform on .page-in turned it into the
  containing block for position:fixed overlays, so the image lightbox, size
  guide and sticky buy bar opened off-screen. page-in now animates opacity only.
- Facebook links are hidden until the owner supplies the real TARVO page URL
  (the old numeric id opened a private/personal profile). Set it in the
  dashboard (socials ? Facebook) and the header/footer/social dock come back.
