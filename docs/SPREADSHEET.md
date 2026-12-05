# Google Sheet: Makutharama Travel Website

Health check: `GET /api/health/sheets`

**Admin panel** (`/admin`) can create and edit most tabs below without opening the spreadsheet. The Sheet remains the database; website read/write goes through the same rows.

Create **tabs** (sheets) with **row 1 = headers** exactly as below. Row 2+ = data.

## `packages`

| slug | title_en | title_id | price_display | price_compare_at | discount_percent | rating | review_count | duration_bucket | duration_label | location | day_type | badge | price_note | description_en | description_id | features | features_id | popular | popular_rank | active | cta | cta_id | hero_image_url |
|------|----------|---------------|------------|----------|---------|--------|-----|
| jakarta-half-day | Jakarta City Half Day Tour | … | per guest | … | false | true | Book Now |
| jakarta-half-day-lunch | Jakarta City Half-Day Tour with Lunch | … | lunch included | … | false | true | Book Now |
| jakarta-full-day | Jakarta City Full Day Tour | $285 | most popular | Full-day guide\|Lunch included\|All fees | true | true | Book Now |

`features`: separate items with `|` (pipe).

`duration_bucket` (untuk filter pencarian): `half` | `full` | `multi`. Jika kosong, website menebak dari `slug` (mis. `jakarta-half-day` → half, `jakarta-full-day` → full).

`hero_image_url`: foto besar di `/journeys/[slug]` — upload via admin, path `/journeys/{slug}.jpg`, URL eksternal, kosong = file lokal `public/journeys/{slug}.*`, atau `none` tanpa gambar.

`price_display` / `discount_percent`: dipakai hanya jika tab **`package_price_tiers`** kosong untuk slug itu, atau untuk badge promosi. Harga checkout utama = tier IDR.

## `package_price_tiers`

Harga operasional **IDR** — website mengonversi ke mata uang tamu (USD/IDR dll.) via `idr_per_usd` / Admin → Currencies.

| package_slug | guest_type | tier | price_idr |
|--------------|------------|------|-----------|
| jakarta-half-day | adult | solo | 1600000 |
| jakarta-half-day | adult | pax_2_4 | 1000000 |
| jakarta-half-day | child | flat | 300000 |

`guest_type`: `adult` | `child`

`tier` (dewasa): `solo` | `solo_one_child` | `pax_2_4` | `pax_5_8` | `pax_9_14` | `pax_15_plus`  
`tier` (anak): `flat` — tarif anak tetap, tidak ikut diskon grup.

Pilih tier dewasa dari jumlah **dewasa** (1 pax; 1 dewasa + anak → `solo_one_child`; 2–4 → `pax_2_4`; …). Kelola lewat **Admin → Prices → Tier IDR**.

Seed: `node scripts/fix-spreadsheet.mjs` (jika tab belum berisi data).

## `characters`

| slug | nama | symbol | description_en | description_id | image_url | sort_order | active |

`image_url`: kosong = pakai file `public/wayang/{slug}.jpg` (dll.); path `/wayang/...` setelah upload admin; URL Drive; **`none`** = tidak tampilkan foto (placeholder).
|------|------|--------|----------------|-----------|------------|--------|
| arjuna | Arjuna | Warrior | He is one of the... | | 1 | true |

Copy from `Puppet Characters (1).xlsx`.

### `image_url` (opsional)

Default: gambar lokal di `public/wayang/{slug}.jpg` (generate / foto studio).  
Isi kolom ini hanya kalau mau **override** dengan URL eksternal.

Untuk foto dari Drive:

1. Upload foto ke Google Drive (folder dokumentasi Lora).
2. Share **Anyone with the link** (viewer).
3. Paste link di `image_url`, contoh:  
   `https://drive.google.com/file/d/FILE_ID/view`  
   (otomatis dikonversi oleh website).

Atau paste URL langsung:  
`https://drive.google.com/uc?export=view&id=FILE_ID`

## `settings`

| key | value |
|-----|-------|
| site_name | The Grand Voyage |
| currency | USD |
| locale_default | en |
| locales_enabled | en\|id\|ja\|zh\|ko |
| locales_order | en\|id\|ja\|zh\|ko |

Atau kelola lewat **Admin → Languages**. `en` & `id` = terjemahan asli di kode; bahasa lain via Google Translate.

## `inquiries` (contact form)

| created_at | name | email | phone | message | locale | status |
|------------|------|-------|-------|---------|--------|--------|

`status`: `new` (default from website) or `read` (set from admin).

## `guest_feedback` (tour reviews from `/feedback`)

| id | created_at | tour_slug | rating | name | email | tour_date | body | locale | status |

Tab is created automatically on first submission. `status`: `new` until reviewed in the sheet (future admin UI optional).

Email: each submission also notifies `EMAIL_STUDIO` (and sends a receipt to the guest if email is filled). See `RESEND_API_KEY` / `EMAIL_FROM` in `.env.local`.

## `orders` (filled by website)

| id | created_at | status | name | phone | email | pickup | transport | package_slugs | total | notes | payment_ref | idempotency_key | vehicle_id | guide_id |

`idempotency_key` stops double-submit. `pending_payment` orders count toward capacity until `cancelled`.

## `order_lines`

| order_id | package_slug | tour_date | qty | subtotal |

## `availability` (hari dibuka untuk booking)

| date | package_slug | transport | capacity | departure_times | booked |

- **Tanpa baris untuk tanggal itu** → website menampilkan **0 slot** (hari tutup).
- `capacity` = kursi **per jam jemput** (bukan total harian).
- `departure_times` = jam yang ditawarkan, pisah koma, mis. `08:00,09:00,13:00,14:00`. Kosong = default tur (`duration_bucket`).
- `booked` = opsional / legacy; jangan taruh jam jemput di sini.

Atur lewat **Admin → Capacity** (kalender); atau edit baris di Sheet.

## `vehicles` / `guides`

| id | name | type | capacity | active | — | id | name | phone | active |

---

**Tampilan Sheet (UI):** jalankan `node scripts/format-spreadsheet.mjs` — README di depan, header rapi, filter, zebra rows, tab lama disembunyikan.

**Tip:** You can delete empty `Sheet1` after tabs exist. Use tab `README` as the in-sheet guide.

## Re-sync from local Excel

After editing `Puppet Characters (1).xlsx` locally:

```bash
python scripts/export-characters.py
node scripts/sync-spreadsheet.mjs
```

This overwrites tab `characters` and ensures `settings`, `orders`, `order_lines` headers exist.