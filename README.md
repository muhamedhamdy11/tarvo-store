# TARVO — Wear Your Everyday

The online home of **TARVO**, an independent Cairo label making modern essentials in small, deliberate runs. Drop 001 is a closed set of six pieces.

The storefront is fully bilingual (Arabic first, RTL by default, English on demand), and the whole purchase journey — browse → product → bag → checkout → confirmation — is implemented end to end.

---

## Stack

| | |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 + a hand-written design system in `app/globals.css` |
| Fonts | Bodoni Moda (Latin display), Inter (Latin UI), IBM Plex Sans Arabic (Arabic UI), Noto Kufi Arabic (Arabic display) — all via `next/font` |
| State | React context + `localStorage` (cart, promo, note, language cookie) |
| Payments | Cash on delivery by default; mobile-wallet seam via Paymob (no cards at launch) |
| Visuals | Curated placeholder photography in `/public/media` (swap in real shoot later) with bespoke SVG “fashion flats” as the fallback |

No UI, animation or state libraries. Everything is first-party so the bundle stays lean and the look stays singular.

---

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the production build
```

Node 20+ recommended.

### Quick tour

1. Land on `/` — hero, ticker, the edit, lookbook rail, standard, set builder, newsletter, FAQ.
2. Switch **AR / EN** from the header. Arabic is the default and drives `dir="rtl"` server-side (no flash).
3. `/shop` — filter by gender + category, sort, quick add.
4. `/product/the-everyday-overshirt` — colour, size, size guide, accordions, complete-the-look.
5. Add three pieces with **Build your set** or add items to the bag → `/checkout` → pay → `/checkout/success`.
6. Track it at `/orders` with the order number and email; the studio view is at `/admin/orders`.

Try a promo at checkout: `TARVO10` (10%), `SET15` (15%, min 3 pieces), `FIRSTTIME` (15%).

---

## Environment

Copy `.env.example` to `.env.local` and adjust:

```bash
PAYMENT_MODE=demo          # demo (cash on delivery only) | paymob (mobile wallet, see below)
NEXT_PUBLIC_PAYMENT_MODE=demo
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Paymob (mobile wallets only)
PAYMOB_API_KEY=
PAYMOB_INTEGRATION_ID_WALLET=
PAYMOB_HMAC_SECRET=

# Contact
NEXT_PUBLIC_WHATSAPP=201104436579
NEXT_PUBLIC_INSTAGRAM=tarvo_eg

# Orders & studio
ORDERS_DIR=                  # optional; defaults to .data/
ADMIN_PASSWORD=              # required for /admin/orders

# Transactional email (Resend)
# Until a custom domain is verified in Resend, keep the Resend test sender
# (onboarding@resend.dev) or your verified sender. Brand contact email: tarvo.eg@gmail.com
ORDER_EMAIL_FROM="TARVO <onboarding@resend.dev>"
ORDER_NOTIFY_EMAIL=

# Newsletter (pick one: webhook or Resend)
NEWSLETTER_WEBHOOK_URL=
NEWSLETTER_WEBHOOK_SECRET=
RESEND_API_KEY=
RESEND_AUDIENCE_ID=
NEWSLETTER_DEV_SINK=0

# Analytics (loaded only after consent)
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_META_PIXEL_ID=
```

`NEXT_PUBLIC_PAYMENT_MODE` mirrors `PAYMENT_MODE` (`demo` | `paymob`). While it is `demo`, online wallets are disabled unless the owner enables the manual backup wallet; the server rejects wallet orders. The browser never collects card details — mobile-wallet payments redirect to the provider's page.

**Manual Etisalat Cash wallet (backup to COD):** Dashboard → Settings → *Etisalat Cash wallet (backup payment)* stores `walletNumber`, `walletName` and `walletEnabled` in the catalog settings (`StoreSettings`). When enabled, checkout offers a manual Etisalat Cash transfer in addition to cash on delivery (even in `demo` mode): the order is created with `mode: "manual"`, `paymentStatus: "pending"` and the wallet snapshot, the customer gets the wallet number + WhatsApp screenshot step on the success page and receipt email, and the owner confirms the transfer from the order page (which marks it `paid` and records the amount in the treasury). The success page also lets the customer upload the transfer screenshot directly (`POST /api/orders/receipt`, order id + checkout email, image validated and compressed in the browser); the owner sees it on the order page in the dashboard. If Paymob is configured, the Paymob wallet flow takes precedence. No environment variables are needed for the manual wallet.

**Pausing orders:** Dashboard → Settings → fees section → *Pause new orders*. While `orderingPaused` is on, the header and product pages show a pause notice, checkout is replaced by a pause page with WhatsApp + shop buttons, and `POST /api/checkout` rejects new orders with `503`. Existing orders, tracking and the dashboard keep working.

**Courier webhook:** `POST /api/webhooks/courier` accepts `COURIER_INBOUND_SECRET` via `x-courier-secret: <secret>` or `Authorization: Bearer <secret>`. `delivered` marks the order delivered, `in_transit`/`out_for_delivery` marks it shipped, `returned` records a courier return, and `failed` records the failed attempt and alerts the owner without changing the order status or releasing reserved stock (the owner decides whether to retry, cancel or mark it returned).

**Admin login throttle:** failed `/api/admin/session` attempts are limited to 8 per IP per 10 minutes. The durable counter lives in Supabase table `admin_login_attempts` + RPC `bump_admin_login_attempt` (run the updated `supabase/schema.sql` once); an in-memory per-instance limiter stays active as a fallback if that table isn't migrated yet.

### Newsletter

The form posts to `app/api/newsletter/route.ts`, which validates the address, applies a basic per-IP rate limit and a honeypot, then delivers the signup to the first configured option:

1. **`NEWSLETTER_WEBHOOK_URL`** — POSTs JSON `{ brand, email, lang, source, at }` to Zapier, Make, a Google Sheet, Mailchimp or your own endpoint. If `NEWSLETTER_WEBHOOK_SECRET` is set, the body is signed with HMAC-SHA256 in the `x-tarvo-signature` header.
2. **`RESEND_API_KEY` + `RESEND_AUDIENCE_ID`** — creates a Resend contact (existing contacts count as success).
3. **`NEWSLETTER_DEV_SINK=1`** — local-only fallback that appends to `.data/newsletter.jsonl`. Do not enable this on Vercel.

If none are configured, the API returns `503` and the form honestly says the list is not open yet, with a mailto link. `.env.local` enables the dev sink so the flow works locally.

### Orders, tracking & the studio dashboard

Every checkout is re-priced on the server and then saved through `lib/orders/store.ts` to `.data/orders.json` (override with `ORDERS_DIR`). The confirmation page links to `/orders`, where a customer proves ownership with the order number plus the email used at checkout. `/admin/orders` is a password-protected fulfilment view — set `ADMIN_PASSWORD` (long and unique) — with status updates (`new → packed → shipped → delivered / cancelled`) and a UTF-8 CSV export.

Transactional email uses Resend. Set `RESEND_API_KEY` and `ORDER_EMAIL_FROM` to send a bilingual HTML/text receipt to the customer and, if `ORDER_NOTIFY_EMAIL` is set, a studio alert. Status changes to shipped/delivered/cancelled email the customer automatically. Without these variables the order is still saved and the UI says email is not switched on yet — no fake “sent” states.

> **Storage:** the file store is perfect for local work and a single long-running server. Vercel’s filesystem is read-only and ephemeral, so a serverless deploy will refuse to save orders (checkout returns a clear 503) and show a warning in the dashboard. Before real orders, either mount a persistent volume and set `ORDERS_DIR`, or replace the six functions in `lib/orders/store.ts` with Postgres/Supabase/Upstash. Everything else stays the same.

### Placeholder photography

`public/media` holds a cohesive warm editorial placeholder set (`hero-editorial`, six `p-*` still lifes, two lookbook frames, a material macro). Each product already points at its image in `lib/data.ts`; `ProductVisual` renders the photo with a tasteful fallback to the bespoke SVG flat when `view="flat"` or the file is unavailable. Replace the files with the same names and 4:5 ratio — no code changes needed. Colour swatches on the product page intentionally keep the SVG flats until there are real colourway shots.

### Analytics & consent

Google Analytics 4 and Meta Pixel are **only loaded after the visitor accepts** in the cookie banner. Set `NEXT_PUBLIC_GA_ID` and/or `NEXT_PUBLIC_META_PIXEL_ID`; with neither set, no banner appears automatically, but “Cookie settings” in the footer still records a choice for later.

Tracked events: page views, `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (with order id) and `newsletter_signup`. Events that happen before consent are held in memory and flushed when consent is given. GA uses `anonymize_ip`; Meta Pixel receives standard ecommerce parameters. Change the choice any time from the footer.

---

## Policies

Four bilingual, editable policy pages live under `/policies`:

| Route | Content |
|---|---|
| `/policies/shipping` | delivery areas, timings, cost, tracking, missed courier |
| `/policies/returns` | 14-day window, how to start, refunds, exceptions, faulty pieces |
| `/policies/privacy` | data collected, cookies/analytics, sharing, rights, retention |
| `/policies/terms` | orders, prices, promotions, product info, IP, liability, governing law |

All copy is in `lib/policies.ts` as typed `{ en, ar }` blocks, shared with the server metadata. The pages share a sticky contents rail, reading progress, section scroll-spy, stats, help card and previous/next navigation.

> These are working drafts written to match how the store actually operates. Before a real launch, have them reviewed by an Egyptian lawyer — especially the privacy, returns and consumer-law sections.

---

## Payments

### Demo mode (default)

`PAYMENT_MODE=demo` runs the full checkout, validates every line server-side, computes shipping/promos/COD and returns an order snapshot. **Cash on delivery only; no online payment is offered and no card details are ever collected.** `PAYMENT_MODE=paymob` (with `NEXT_PUBLIC_PAYMENT_MODE=paymob` and the Paymob keys below) adds the mobile-wallet tab and redirects customers to Paymob's wallet page. Cards are not offered at launch.

- Order details live in `sessionStorage` (`tarvo_last_order`) and are cleared when a new order starts.
- Nothing is persisted in a database. For a real launch, add a DB (see below).

### Paymob (Egypt — mobile wallets)

Paymob's wallet integration covers Vodafone Cash, Orange Cash, Etisalat Cash and WE Pay; card integrations are intentionally not required. The route returns a clear 503 until `PAYMOB_API_KEY` and `PAYMOB_INTEGRATION_ID_WALLET` are added. Flow (all server-side, implemented in `lib/payments/paymob.ts`):

1. Authenticate → get an auth token.
2. Create an order → get `order_id`.
3. Request a payment key for the wallet integration (`PAYMOB_INTEGRATION_ID_WALLET`).
4. Call `/acceptance/payments/pay` with the customer's phone → redirect to the returned wallet URL.
5. Verify `/api/webhooks/paymob` HMAC-SHA512 with `PAYMOB_HMAC_SECRET` before marking the order paid (amount and currency must match).

Keep all of this server-side. Never expose integration keys to the browser.

---

## Deploy on Vercel

1. Push the repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new). Framework preset: **Next.js**. No build tweaks needed.
3. Add the environment variables from `.env.example` in **Project → Settings → Environment Variables**.
4. Set `NEXT_PUBLIC_SITE_URL` to your production URL (for absolute links, sitemap and wallet return URLs).
5. Deploy. Add the custom domain in **Settings → Domains**.

> Before taking real orders on Vercel, replace the file order store or mount a persistent volume. Serverless filesystems are ephemeral; the app detects a failed write and refuses the order rather than losing it.
>
> **Supabase (production order storage) — wired in code, minutes to activate:**
>
> 1. Create a project at [supabase.com](https://supabase.com) (nearest EU region is fine).
> 2. In the dashboard go to **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and run it (creates `orders` + `orders_audit` with RLS on and no public policies).
> 3. Copy **Project URL** and the **`service_role`** key from **Settings → API**. The key is server-only: put it in Vercel/.env.local only — never in chat, git, or a `NEXT_PUBLIC_` variable.
> 4. Set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in the environment (see below). `lib/orders/store.ts` then reads/writes Supabase automatically; with them empty it falls back to the local `.data/` files for development.

---

## Where things live

```
  app/
  layout.tsx              fonts, language cookie, global chrome, JSON-LD
  page.tsx                home composition
  globals.css             the entire design system
  shop/page.tsx           shop shell (filters are client-side)
  product/[slug]/page.tsx product metadata + JSON-LD
  checkout/page.tsx       checkout
  checkout/success/       confirmation
  orders/page.tsx         customer order tracking
  admin/orders/           password-protected studio dashboard
  policies/               policy index + four editorial policy pages
  api/checkout/route.ts   server-side pricing, persistence, payment seam
  api/orders/lookup/      order number + email verification
  api/orders/exchange/    size exchange / return requests (audit-logged)
  api/admin/              session, status update, CSV export
  api/newsletter/route.ts validated signups → webhook / Resend / dev sink
components/
  Logo.tsx                T-mark, wordmark, seal
  ProductVisual.tsx       photo layer + all six SVG garment flats
  ProductCard.tsx         tilt card + quick add
  ConsentAnalytics.tsx    cookie banner + GA4 / Meta Pixel loader
  admin/                  studio login, status + resend controls
  orders/                 order lookup UI
  policies/               policy index and article layouts
  product/                detail page, size guide, complete-the-look rail
  WelcomePromo.tsx        dismissible first-order offer (FIRSTTIME)
  checkout/               checkout + success
  home/                   hero, ticker, edit, lookbook, standard, set, newsletter, faq
lib/
  data.ts                 products, media paths, brand constants, size guide, lookbook
  i18n.tsx                every EN/AR string
  cart.tsx                cart, promos, totals (localStorage)
  orders/                 order types, file store, Resend templates, admin auth
  admin-copy.ts           bilingual dashboard strings
  policies.ts             all four policies in EN/AR + helper map
  analytics.ts            consent state, event queue, GA/Meta adapters
  format.ts               EGP formatting, cx helper
```

### Editing the catalogue

Everything is in `lib/data.ts`: six products with bilingual names/stories, prices in EGP, colours with hex values, sizes, fabric, fit, care and details. Add a product there and it appears on the shop, set builder, search and lookbook automatically.

### Editing copy

All interface strings are in `lib/i18n.tsx` in the `en` and `ar` dictionaries. Keep both in sync — the Arabic dictionary is typed against the English one, so a missing key fails type-checking.

### Using real campaign photography

The placeholder shoot is already wired through `next/image`. Replace the files in `public/media` with the real ones using the same names and a 4:5 ratio; product records in `lib/data.ts` point at them via `img(...)`. `ProductVisual` keeps the SVG flats as a deliberate fallback (and for colour swatches) — pass `view="flat"` anywhere you want the drawn version. `images.unoptimized` is on for simple static-export-friendly deploys; turn it off to use Vercel image optimisation.

---

## What is already handled

- Server-side re-pricing of every cart line, size and colour (a tampered client cannot change prices).
- Egyptian mobile + email validation on both client and server.
- Flat 60 EGP standard shipping across Egypt (1–3 working days Cairo & Giza, 3–5 elsewhere), +25 EGP cash handling, configurable in the dashboard.
- Promo rules shared between client UX and server enforcement.
- `robots.txt`, `sitemap.xml` (including policies), product JSON-LD, canonical metadata, favicon.
- Branded Open Graph / Twitter share image (1200×630, generated at build), Apple touch icon and web manifest.
- Reduced-motion support, keyboard-operable drawers and menus, visible focus states, a skip-to-content link and semantic landmarks.
- No horizontal scroll at 360 px; Arabic letter-spacing is neutralised globally for RTL.
- Newsletter signups validated server-side, with honeypot, rate limiting and HMAC-signed webhooks.
- GA4 / Meta Pixel behind explicit consent, with a working “Cookie settings” control and pre-consent event queue.
- Every order persisted server-side, with customer tracking by order number + email and a password-protected studio dashboard (status workflow, email resend, CSV export).
- Bilingual transactional email via Resend, skipped honestly when email is not configured.
- "Complete the look" rail with curated pairings and one-tap add, model size/fit notes per product, a dismissible welcome offer (15% `FIRSTTIME`), WhatsApp bag sharing from the cart drawer, and self-serve exchange/return requests from order tracking (recorded in the audit log for the studio).

## Sensible next steps

1. Activate Supabase in production (create the project, run `supabase/schema.sql`, set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) — the store code already supports it.
2. Catalog dashboard on Supabase (products, prices, promos and collections editable from `/admin`) once production storage is live.
2. Paymob wallet webhook live testing and refund handling.
3. Real product photography and a 15-second campaign film for the hero.
4. Inventory counts per size, with “sold out” states wired to the data.
5. Instagram feed (the brand lives on `@tarvo_eg`) and WhatsApp order updates.
6. Legal review of the four policy pages before selling for real.

---

© 2026 TARVO. Designed in Egypt.
