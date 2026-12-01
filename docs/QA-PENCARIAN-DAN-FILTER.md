# QA: Pencarian & filter situs Laora

> **Versi Excel (disarankan untuk centang manual):** [`QA-PENCARIAN-DAN-FILTER.xlsx`](./QA-PENCARIAN-DAN-FILTER.xlsx) — ulang generate: `python docs/_build_qa_excel.py` dari folder `website`.

Dokumen ini untuk **cek manual satu per satu** semua tombol dan alur terkait pencarian (header overlay, filter tur, homepage, halaman Journeys, Inspiration, Car Rental).

**Cara pakai**

- Jalankan dev: `npm run dev` di folder `website`.
- Centang `- [ ]` → `- [x]` setelah dicek.
- Catat tanggal, perangkat, dan bahasa di bagian **Log sesi** di bawah.
- Uji **minimal dua lebar layar**: mobile (&lt;1024px) dan desktop (≥1024px).
- Uji **dua bahasa** (ID / EN) lewat switcher di header atau di dalam overlay.

---

## Ringkasan arsitektur (referensi cepat)

| Area | File utama | Hasil yang diharapkan |
|------|------------|------------------------|
| Tombol buka/tutup search | `HeaderClient.tsx`, `SiteSearchOverlay.tsx` | Overlay fullscreen, fokus ke input |
| Query bebas (smart route) | `resolve-site-search.ts` | URL tujuan beda per kata kunci |
| Filter lanjutan di overlay | `TourSearchBar.tsx` (di dalam overlay) | `/journeys?location=&duration=&date=` |
| Filter di halaman Journeys | `journeys/page.tsx` + `TourSearchBar` | Tab durasi + banner tanggal + pagination |
| Filter homepage | `PopularToursSearchBar.tsx` | Chip durasi + redirect Journeys |
| Artikel | `InspirationHub.tsx` | `?q=` + kategori + halaman |
| Mobil | `car-rental/page.tsx` | `?q=` + filter katalog |

---

## A. Prasyarat & header (semua halaman kecuali home khusus)

### A1. Home (header **cinema** — `/`)

- [ ] Logo mengarah ke `/`.
- [ ] **Mobile**: tombol ⌕ membuka overlay search.
- [ ] **Mobile**: tombol **Menu** membuka nav; pilih satu link → menu tertutup & navigasi benar.
- [ ] **Mobile**: CTA **Pesan** ke `/journeys`.
- [ ] **Desktop (lg+)**: tombol **Cari** (dengan label) membuka overlay.
- [ ] **Desktop**: nav bar utama (bawah header) tampil & link aktif sesuai halaman.
- [ ] **Desktop**: CTA journeys (pendek / panjang di xl) ke `/journeys`.
- [ ] Switcher **bahasa** & **mata uang** di header (desktop) masih berfungsi saat overlay **tidak** terbuka.

### A2. Halaman dalam (header **default** — contoh `/journeys`, `/inspiration`, dll.)

- [ ] Tampilan header berbeda dari home (bukan cinema) tetapi tombol search tetap ada.
- [ ] Ulangi poin buka overlay dari A1.

---

## B. Overlay search global (`SiteSearchOverlay`)

### B1. Membuka & menutup

- [ ] Overlay muncul di bawah offset header; background gelap; scroll body terkunci.
- [ ] Fokus otomatis masuk ke kolom ketik (~80ms setelah buka).
- [ ] **Tutup** lewat tombol **×** pada pill search → overlay hilang, scroll body normal.
- [ ] **Tutup** lewat klik area gelap (backdrop) → sama.
- [ ] **Tutup** lewat tombol **Escape** → sama.
- [ ] Setelah tutup, buka lagi → state query kosong; panel filter lanjutan **tidak** lagi terbuka (reset).

### B2. Submit query bebas

- [ ] **Enter** di input (atau submit form) menutup overlay lalu navigasi (lihat matriks **C**).
- [ ] Query dengan spasi di awal/akhir di-trim sebelum routing.
- [ ] Query kosong → `/journeys` (tanpa query string).

### B3. Baris aksi bawah overlay

- [ ] Link **Lihat semua tur** (`browseJourneys`) → `/journeys`, overlay tertutup.
- [ ] Toggle **Filter tur (lokasi & tanggal)** (`searchAdvanced`) → panel putih `TourSearchBar` muncul/hilang.
- [ ] Saat panel lanjutan terbuka, switcher bahasa/mata uang di kanan bar tetap bisa diklik (jika tampil).

### B4. Panel filter lanjutan (di dalam overlay)

Gunakan komponen yang sama dengan halaman Journeys, tapi **overlay harus tertutup** setelah submit.

- [ ] **Lokasi**: default `Jakarta`; ubah (mis. kota lain) ikut terkirim sebagai `location`.
- [ ] **Durasi**: opsi Semua / Setengah hari / Sehari penuh → param `duration=half|full` atau tidak ada jika Semua.
- [ ] **Tanggal**: tidak bisa pilih sebelum tanggal minimum (lead time); tanggal terpilih → `date=YYYY-MM-DD` di URL.
- [ ] Tombol **Cari tur** → `/journeys?...`, overlay tertutup.
- [ ] Kombinasi: lokasi + durasi + tanggal sekaligus → semua param ada di URL.

---

## C. Matriks routing query bebas (`resolveSiteSearchHref`)

Setelah submit dari overlay, cek **URL akhir** dan halaman yang dimuat. Ganti `QUERY` dengan string uji (encode di browser otomatis).

| # | Ketik di search | URL yang diharapkan | Catatan |
|---|-----------------|---------------------|---------|
| C1 | *(kosong)* | `/journeys` | |
| C2 | `jakarta tour` | `/journeys?q=jakarta+tour` | default = tur |
| C3 | `car rental` | `/car-rental?q=...` | hint mobil |
| C4 | `sewa mobil` | `/car-rental?q=...` | bahasa ID |
| C5 | `rental` | `/car-rental?q=rental` | kata tunggal |
| C6 | `vip car` | `/car-rental?q=...` | |
| C7 | `wayang` | `/wayang` | **bukan** inspiration |
| C8 | `wayang tips` | `/inspiration?q=...` | kata `tips` → inspiration, bukan `/wayang` |
| C9 | `inspiration jakarta` | `/inspiration?q=...` | hint artikel |
| C10 | `artikel heritage` | `/inspiration?q=...` | |
| C11 | `blog food` | `/inspiration?q=...` | |
| C12 | `cerita kota tua` | `/inspiration?q=...` | |
| C13 | `wayang blog` | `/inspiration?q=...` | `blog` mengalahkan wayang→/wayang |

Tambahan uji wayang: `wayang jakarta` → `/wayang` (hanya kata wayang tanpa hint artikel).

Untuk tiap baris:

- [ ] URL benar
- [ ] Konten halaman masuk akal (ada hasil / empty state / pesan no-match)
- [ ] Overlay sudah tertutup

---

## D. Halaman `/journeys` — search bar + tab + pagination

### D1. `TourSearchBar` (permanen di halaman)

- [ ] Submit dengan hanya lokasi → `?location=...`
- [ ] Submit durasi half/full → daftar kartu hanya tur bucket yang sesuai
- [ ] Submit dengan tanggal valid → banner status tanggal muncul; daftar difilter tur yang masih ada slot shared (min. 2 tamu)
- [ ] Tanggal di luar lead time tidak dipakai (tidak muncul di URL / tidak memfilter)
- [ ] **Empty state** teks “tidak ada tur” saat kombinasi filter kosong

### D2. Query `?q=` dari overlay

- [ ] Nama tur, slug, deskripsi, atau lokasi yang cocok menampilkan kartu
- [ ] `q` + `location` + `duration` bersamaan → semua filter AND (persempit hasil)

### D3. Tab day type

- [ ] Tab **Semua** / **Day trip** / **Multi day** (multi day hanya tampil jika ada paket multi day di data)
- [ ] Ganti tab mempertahankan `location`, `duration`, `q`, `date` di URL; `page` direset
- [ ] Style tab aktif (charcoal) vs nonaktif

### D4. Pagination

- [ ] Jika &gt;6 hasil: **Sebelumnya** / **Berikutnya** dan nomor halaman
- [ ] Param `page` ikut param filter lain

### D5. Kartu tur

- [ ] Klik kartu / **Pesan** (sesuai label) menuju detail booking dengan `date` di query jika tanggal dipilih
- [ ] Harga mengikuti mata uang visitor

### D6. Alias `/tours`

- [ ] `/tours` dan `/tours?location=Jakarta` redirect ke `/journeys` dengan query yang sama

---

## E. Homepage — section tur populer (`PopularToursSearchBar`)

- [ ] Chip **Setengah hari** / **Sehari penuh** / **Semua**: hanya **memfilter kartu di home** (tidak ubah URL).
- [ ] Chip aktif berganti style (charcoal).
- [ ] Jika tidak ada tur untuk durasi → pesan `emptyFiltered`.
- [ ] Field lokasi + tanggal + tombol CTA section → navigasi ke `/journeys?location=&date=` (tanpa `duration` di URL; durasi hanya client-side di home).
- [ ] Link **Katalog lengkap** (di section) ke `/journeys`.

---

## F. Halaman `/inspiration`

### F1. Search & kategori

- [ ] Submit kolom **Cari artikel** → `?q=...`, halaman reset ke 1
- [ ] Pill **Semua** + tiap kategori → `?category=...`, daftar berubah
- [ ] `q` + kategori bersamaan
- [ ] **No results** saat tidak cocok

### F2. Carousel & navigasi

- [ ] Slide otomatis (jika &gt;1 featured); dot navigasi ganti slide
- [ ] Klik kartu/carousel → detail `/inspiration/[slug]`
- [ ] Pagination angka + prev/next

### F3. Dari search global

- [ ] Arrived dari overlay dengan query artikel (lihat C9–C12) → `q` terbaca di URL dan filter jalan

---

## G. Halaman `/car-rental` (dari search global)

- [ ] Tanpa `?q=` → semua kendaraan katalog
- [ ] `?q=car rental jakarta` → kata hint (`car`, `rental`, `mobil`, dll.) di-strip; sisa dipakai filter nama/tipe/slug
- [ ] Jika tidak ada match setelah strip → pesan no vehicle match + tetap tampilkan katalog penuh
- [ ] Form browser (tanggal, kota, pilih mobil, bayar) **di luar** scope dokumen ini — hanya pastikan halaman terbuka benar dari search

---

## H. Preferensi di dalam overlay

- [ ] Buka overlay → ubah **bahasa** → halaman refresh/label berubah; overlay state (buka/tutup) sesuai desain (biasanya refresh menutup overlay)
- [ ] Ubah **mata uang** dari overlay → harga di halaman berikutnya konsisten

---

## I. Aksesibilitas & keyboard

- [ ] Tombol search punya `aria-label` (Cari / Tutup)
- [ ] Dialog overlay: `aria-modal`, label sr-only pada input
- [ ] Trap fokus tidak wajib, tetapi Tab tidak membuat halaman di belakang scroll saat overlay terbuka
- [ ] Chip durasi homepage: `aria-pressed` mengikuti state

---

## J. Regresi visual (opsional)

- [ ] Home cinema: tombol search kontras di atas video
- [ ] Overlay animasi drop (`search-drop`) tidak memotong pill di mobile kecil
- [ ] Panel filter lanjutan tidak keluar dari layar (scroll dalam viewport jika perlu)

---

## Log sesi

| Tanggal | Tester | Browser | Viewport | Bahasa | Catatan |
|---------|--------|---------|----------|--------|---------|
| | | | | | |

---

## Bug / catatan

<!-- Salin blok ini per temuan -->

```
ID:
Halaman:
Langkah:
Harapan:
Aktual:
Screenshot:
```

---

*Terakhir diselaraskan dengan kode: `SiteSearchOverlay`, `resolve-site-search`, `TourSearchBar`, `PopularToursSearchBar`, `journeys/page`, `InspirationHub`, `car-rental/page`.*