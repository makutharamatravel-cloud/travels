# Makutharama · The Grand Voyage (landing)

Next.js landing page based on the client mockup (`the-grand-voyage-landing.jpg`), with **Cormorant Garamond** + **Source Sans 3** typography and Jakarta / Makutharama copy.

## Run locally

```bash
cd website
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- Next.js 16 (App Router)
- Tailwind CSS 4
- **Google Sheets** (content + orders) via service account — see `docs/SPREADSHEET.md`
- Fallback copy in `src/lib/content.ts` if sheet tabs are empty

## Env

```env
GOOGLE_SHEETS_ID=
# Local: path to JSON file
GOOGLE_APPLICATION_CREDENTIALS=./.secrets/google-service-account.json
# Vercel / serverless: paste the full service account JSON on one line (file paths do not deploy)
GOOGLE_SERVICE_ACCOUNT_JSON=
# Opsional — autocomplete jemput & drop-off di /booking/detail (Geoapify, gratis)
GEOAPIFY_API_KEY=
# Opsional — admin destinasi (Google Places)
GOOGLE_MAPS_API_KEY=
```

Health: `/api/health/sheets` · Packages: `/api/packages`

## Booking & admin

- Guest checkout: `/book` → `orders` + `order_lines`
- Tour catalog (Ekaputra-style): `/journeys` · alias `/tours` — search, tabs, pagination
- Destination hub: `/destination/jakarta` (Bandung/Yogya/Bromo = coming soon)
- Inspiration blog seed: `/inspiration` · `/inspiration/[slug]`
- Car rental teaser: `/car-rental` · contact alias: `/contact-us`
- Sticky header + mobile menu, tour search, floating WhatsApp (`NEXT_PUBLIC_WHATSAPP`)
- About & contact: `/about`, `/contact` (inquiries tab; kolom `status`: `new` / `read`)
- Multi-language: EN/ID native + Google Translate (ZH, JA, KO, …) — Admin → **Languages** (`locales_*` di tab `settings`)
- Preferensi pengunjung: cookie `visitor_lang` (1 tahun), switcher dinamis di header
- Admin: `/admin/login` — `ADMIN_PASSWORD` di `.env.local`
  - Overview (funnel, VIP vs shared, chart 7 hari)
  - Orders (edit + reschedule baris)
  - Availability overrides
  - Fleet, Packages, Wayang, Settings, Inquiries

Demo data: `node scripts/seed-demo-data.mjs` (vehicles, guides, sample order, inquiry demo)

## Midtrans (Visa / Mastercard / Amex)

Set in `.env.local` for live Snap checkout (card-only). Without these, `/book/pay` uses **demo** simulate.

```env
MIDTRANS_SERVER_KEY=SB-Mid-server-...
MIDTRANS_CLIENT_KEY=SB-Mid-client-...
MIDTRANS_IS_PRODUCTION=false
```

Sandbox test cards: [Midtrans docs](https://docs.midtrans.com/docs/testing-payment-on-sandbox).

## Still on the roadmap

- Email notifications production-ready
- Konten wayang & paket lengkap di Sheet
- Deploy hosting + env production
