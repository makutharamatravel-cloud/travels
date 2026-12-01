"""Generate QA-PENCARIAN-DAN-FILTER.xlsx — run from repo: python docs/_build_qa_excel.py"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parent / "QA-PENCARIAN-DAN-FILTER.xlsx"

HEADER_FILL = PatternFill(start_color="2C2824", end_color="2C2824", fill_type="solid")
HEADER_FONT = Font(color="F5F0E8", bold=True)
SECTION_FILL = PatternFill(start_color="E8E4DC", end_color="E8E4DC", fill_type="solid")

# (id, grup, subgrup, langkah, harapan)
CHECKLIST: list[tuple[str, str, str, str, str]] = [
    # A1
    ("A1-01", "A Header", "A1 Home cinema", "Logo klik", "Navigasi ke /"),
    ("A1-02", "A Header", "A1 Home cinema", "Mobile: tombol search (⌕)", "Overlay search terbuka"),
    ("A1-03", "A Header", "A1 Home cinema", "Mobile: Menu → pilih link nav", "Menu tertutup, halaman benar"),
    ("A1-04", "A Header", "A1 Home cinema", "Mobile: CTA Pesan", "Ke /journeys"),
    ("A1-05", "A Header", "A1 Home cinema", "Desktop: tombol Cari", "Overlay terbuka"),
    ("A1-06", "A Header", "A1 Home cinema", "Desktop: nav bar + link aktif", "Aktif sesuai halaman"),
    ("A1-07", "A Header", "A1 Home cinema", "Desktop: CTA journeys", "Ke /journeys (label pendek/panjang)"),
    ("A1-08", "A Header", "A1 Home cinema", "Switcher bahasa & mata uang (overlay tertutup)", "Berfungsi normal"),
    # A2
    ("A2-01", "A Header", "A2 Halaman dalam", "Header bukan cinema, search ada", "Tombol search sama fungsi"),
    ("A2-02", "A Header", "A2 Halaman dalam", "Ulangi buka overlay", "Sama seperti A1 mobile/desktop"),
    # B1
    ("B1-01", "B Overlay", "B1 Buka/tutup", "Buka overlay", "Di bawah header, backdrop gelap, scroll terkunci"),
    ("B1-02", "B Overlay", "B1 Buka/tutup", "Fokus input", "Kursor di kolom ketik setelah buka"),
    ("B1-03", "B Overlay", "B1 Buka/tutup", "Tutup tombol ×", "Overlay hilang, scroll normal"),
    ("B1-04", "B Overlay", "B1 Buka/tutup", "Tutup klik backdrop", "Sama seperti ×"),
    ("B1-05", "B Overlay", "B1 Buka/tutup", "Tutup Escape", "Sama"),
    ("B1-06", "B Overlay", "B1 Buka/tutup", "Buka ulang setelah tutup", "Query kosong; filter lanjutan tertutup"),
    # B2
    ("B2-01", "B Overlay", "B2 Submit query", "Enter / submit form", "Overlay tutup + navigasi (matriks C)"),
    ("B2-02", "B Overlay", "B2 Submit query", "Query dengan spasi ujung", "Di-trim sebelum routing"),
    ("B2-03", "B Overlay", "B2 Submit query", "Query kosong", "/journeys tanpa query string"),
    # B3
    ("B3-01", "B Overlay", "B3 Aksi bawah", "Lihat semua tur", "/journeys, overlay tutup"),
    ("B3-02", "B Overlay", "B3 Aksi bawah", "Toggle filter lanjutan", "Panel TourSearchBar tampil/sembunyi"),
    ("B3-03", "B Overlay", "B3 Aksi bawah", "Switcher bahasa/mata uang saat panel terbuka", "Masih bisa diklik"),
    # B4
    ("B4-01", "B Overlay", "B4 Filter lanjutan", "Lokasi (default Jakarta)", "Param location di URL"),
    ("B4-02", "B Overlay", "B4 Filter lanjutan", "Durasi half/full/semua", "duration=half|full atau tidak ada"),
    ("B4-03", "B Overlay", "B4 Filter lanjutan", "Tanggal min lead time", "date=YYYY-MM-DD di URL"),
    ("B4-04", "B Overlay", "B4 Filter lanjutan", "Cari tur", "/journeys?..., overlay tutup"),
    ("B4-05", "B Overlay", "B4 Filter lanjutan", "Kombinasi lokasi+durasi+tanggal", "Semua param di URL"),
    # C meta (per skenario — check 3 sub-items in notes)
    ("C-URL", "C Routing", "C Matriks", "Tiap baris sheet Routing: URL", "URL sesuai kolom harapan"),
    ("C-KON", "C Routing", "C Matriks", "Tiap baris: konten halaman", "Hasil / empty / no-match masuk akal"),
    ("C-OVL", "C Routing", "C Matriks", "Tiap baris: setelah submit", "Overlay tertutup"),
    # D
    ("D1-01", "D Journeys", "D1 Search bar", "Submit lokasi saja", "?location=..."),
    ("D1-02", "D Journeys", "D1 Search bar", "Durasi half/full", "Kartu sesuai bucket"),
    ("D1-03", "D Journeys", "D1 Search bar", "Tanggal valid", "Banner tanggal + filter slot shared"),
    ("D1-04", "D Journeys", "D1 Search bar", "Tanggal di luar lead time", "Tidak dipakai di URL/filter"),
    ("D1-05", "D Journeys", "D1 Search bar", "Filter kosong", "Empty state tidak ada tur"),
    ("D2-01", "D Journeys", "D2 Query q", "q cocok nama/slug/desk/lokasi", "Kartu tampil"),
    ("D2-02", "D Journeys", "D2 Query q", "q + location + duration", "Filter AND"),
    ("D3-01", "D Journeys", "D3 Tab", "Tab Semua / Day trip / Multi day", "Multi day hanya jika ada paket"),
    ("D3-02", "D Journeys", "D3 Tab", "Ganti tab", "Param filter kecuali page; page reset"),
    ("D3-03", "D Journeys", "D3 Tab", "Style tab aktif", "Charcoal vs nonaktif"),
    ("D4-01", "D Journeys", "D4 Pagination", ">6 hasil", "Prev/next + nomor halaman"),
    ("D4-02", "D Journeys", "D4 Pagination", "Ganti halaman", "page + filter lain di URL"),
    ("D5-01", "D Journeys", "D5 Kartu", "Pesan / detail", "Booking + date di query jika ada"),
    ("D5-02", "D Journeys", "D5 Kartu", "Harga", "Sesuai mata uang visitor"),
    ("D6-01", "D Journeys", "D6 Alias", "/tours dan /tours?...", "Redirect ke /journeys"),
    # E
    ("E-01", "E Homepage", "Popular tours", "Chip durasi", "Filter kartu lokal only, URL tidak berubah"),
    ("E-02", "E Homepage", "Popular tours", "Chip aktif style", "Charcoal"),
    ("E-03", "E Homepage", "Popular tours", "Tidak ada tur durasi", "Pesan emptyFiltered"),
    ("E-04", "E Homepage", "Popular tours", "Lokasi+tanggal+CTA", "/journeys?location&date"),
    ("E-05", "E Homepage", "Popular tours", "Katalog lengkap", "/journeys"),
    # F
    ("F1-01", "F Inspiration", "F1 Search", "Cari artikel submit", "?q=..., page=1"),
    ("F1-02", "F Inspiration", "F1 Search", "Pill kategori", "?category=..., daftar berubah"),
    ("F1-03", "F Inspiration", "F1 Search", "q + kategori", "Keduanya aktif"),
    ("F1-04", "F Inspiration", "F1 Search", "Tidak ada hasil", "No results"),
    ("F2-01", "F Inspiration", "F2 UI", "Carousel auto + dots", "Slide berganti"),
    ("F2-02", "F Inspiration", "F2 UI", "Klik kartu", "/inspiration/[slug]"),
    ("F2-03", "F Inspiration", "F2 UI", "Pagination", "Angka + prev/next"),
    ("F3-01", "F Inspiration", "F3 Global search", "Dari overlay artikel", "q di URL, filter jalan"),
    # G
    ("G-01", "G Car rental", "Halaman", "Tanpa q", "Semua kendaraan"),
    ("G-02", "G Car rental", "Halaman", "q dengan hint mobil", "Strip hint, filter sisa"),
    ("G-03", "G Car rental", "Halaman", "No match setelah strip", "Pesan + katalog penuh"),
    ("G-04", "G Car rental", "Halaman", "Datang dari search global", "Halaman benar terbuka"),
    # H I J
    ("H-01", "H Preferensi", "Overlay", "Ganti bahasa dari overlay", "Label refresh; overlay sesuai desain"),
    ("H-02", "H Preferensi", "Overlay", "Ganti mata uang", "Harga konsisten halaman berikutnya"),
    ("I-01", "I A11y", "Keyboard", "aria-label Cari/Tutup", "Ada di tombol"),
    ("I-02", "I A11y", "Keyboard", "Dialog aria-modal + sr-only", "Terbaca assistive tech"),
    ("I-03", "I A11y", "Keyboard", "Tab saat overlay", "Belakang tidak scroll aneh"),
    ("I-04", "I A11y", "Keyboard", "Chip homepage aria-pressed", "Mengikuti state"),
    ("J-01", "J Visual", "Opsional", "Search di home cinema", "Kontras cukup"),
    ("J-02", "J Visual", "Opsional", "Animasi overlay mobile", "Pill tidak terpotong"),
    ("J-03", "J Visual", "Opsional", "Panel filter lanjutan", "Muat di viewport"),
]

ROUTING = [
    ("C1", "(kosong)", "/journeys", "Default listing"),
    ("C2", "jakarta tour", "/journeys?q=jakarta+tour", "Default = tur"),
    ("C3", "car rental", "/car-rental?q=...", "Hint mobil"),
    ("C4", "sewa mobil", "/car-rental?q=...", "Bahasa ID"),
    ("C5", "rental", "/car-rental?q=rental", "Kata tunggal"),
    ("C6", "vip car", "/car-rental?q=...", ""),
    ("C7", "wayang", "/wayang", "Bukan inspiration"),
    ("C8", "wayang tips", "/inspiration?q=...", "tips → inspiration"),
    ("C9", "inspiration jakarta", "/inspiration?q=...", "Hint artikel"),
    ("C10", "artikel heritage", "/inspiration?q=...", ""),
    ("C11", "blog food", "/inspiration?q=...", ""),
    ("C12", "cerita kota tua", "/inspiration?q=...", ""),
    ("C13", "wayang blog", "/inspiration?q=...", "blog mengalahkan /wayang"),
    ("C14", "wayang jakarta", "/wayang", "Wayang tanpa hint artikel"),
]

ARCH = [
    ("Tombol buka/tutup search", "HeaderClient.tsx, SiteSearchOverlay.tsx", "Overlay fullscreen, fokus input"),
    ("Query bebas (smart route)", "resolve-site-search.ts", "URL beda per kata kunci"),
    ("Filter lanjutan overlay", "TourSearchBar.tsx", "/journeys?location&duration&date"),
    ("Filter halaman Journeys", "journeys/page.tsx", "Tab + banner tanggal + pagination"),
    ("Filter homepage", "PopularToursSearchBar.tsx", "Chip durasi + redirect Journeys"),
    ("Artikel", "InspirationHub.tsx", "?q= + kategori + halaman"),
    ("Mobil", "car-rental/page.tsx", "?q= + filter katalog"),
]


def style_header_row(ws, row: int, ncol: int) -> None:
    for c in range(1, ncol + 1):
        cell = ws.cell(row=row, column=c)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(vertical="center", wrap_text=True)


def set_widths(ws, widths: dict[int, float]) -> None:
    for col, w in widths.items():
        ws.column_dimensions[get_column_letter(col)].width = w


def main() -> None:
    wb = Workbook()

    # --- Panduan ---
    ws0 = wb.active
    ws0.title = "Panduan"
    ws0["A1"] = "QA: Pencarian & filter situs Laora"
    ws0["A1"].font = Font(bold=True, size=14)
    lines = [
        "Cara pakai:",
        "1. Jalankan npm run dev di folder website.",
        "2. Isi sheet Checklist: kolom Lulus (Y/N), centang Mobile/Desktop/Bahasa ID/EN.",
        "3. Uji sheet Routing untuk setiap query.",
        "4. Catat sesi di Log Sesi; bug di sheet Bug.",
        "5. Uji viewport mobile (<1024px) dan desktop (≥1024px).",
    ]
    for i, line in enumerate(lines, start=3):
        ws0[f"A{i}"] = line
    ws0["A10"] = "Referensi arsitektur"
    ws0["A10"].font = Font(bold=True)
    arch_headers = ["Area", "File utama", "Hasil diharapkan"]
    for c, h in enumerate(arch_headers, 1):
        ws0.cell(11, c, h)
    style_header_row(ws0, 11, 3)
    for r, row in enumerate(ARCH, 12):
        for c, val in enumerate(row, 1):
            ws0.cell(r, c, val)
    set_widths(ws0, {1: 28, 2: 42, 3: 48})

    # --- Checklist ---
    ws1 = wb.create_sheet("Checklist")
    headers = [
        "ID",
        "Grup",
        "Subgrup",
        "Langkah uji",
        "Hasil yang diharapkan",
        "Lulus",
        "Mobile",
        "Desktop",
        "Bahasa ID",
        "Bahasa EN",
        "Catatan",
    ]
    for c, h in enumerate(headers, 1):
        ws1.cell(1, c, h)
    style_header_row(ws1, 1, len(headers))
    ws1.freeze_panes = "A2"
    ws1.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{1 + len(CHECKLIST)}"

    dv_yn = DataValidation(type="list", formula1='"Y,N,—"', allow_blank=True)
    dv_chk = DataValidation(type="list", formula1='"✓"', allow_blank=True)
    ws1.add_data_validation(dv_yn)
    ws1.add_data_validation(dv_chk)

    for r, row in enumerate(CHECKLIST, 2):
        for c, val in enumerate(row, 1):
            ws1.cell(r, c, val)
            ws1.cell(r, c).alignment = Alignment(wrap_text=True, vertical="top")
        for col in (6,):
            dv_yn.add(ws1.cell(r, col))
        for col in (7, 8, 9, 10):
            dv_chk.add(ws1.cell(r, col))

    set_widths(ws1, {1: 10, 2: 14, 3: 18, 4: 38, 5: 42, 6: 8, 7: 8, 8: 8, 9: 10, 10: 10, 11: 28})

    # --- Routing ---
    ws2 = wb.create_sheet("Routing")
    rh = ["Kode", "Ketik di search", "URL diharapkan", "Catatan", "URL aktual OK", "Halaman OK", "Overlay tutup"]
    for c, h in enumerate(rh, 1):
        ws2.cell(1, c, h)
    style_header_row(ws2, 1, len(rh))
    ws2.freeze_panes = "A2"
    for r, row in enumerate(ROUTING, 2):
        for c, val in enumerate(row, 1):
            ws2.cell(r, c, val)
            ws2.cell(r, c).alignment = Alignment(wrap_text=True, vertical="top")
    dv_yn2 = DataValidation(type="list", formula1='"Y,N"', allow_blank=True)
    ws2.add_data_validation(dv_yn2)
    for r in range(2, 2 + len(ROUTING)):
        for col in (5, 6, 7):
            dv_yn2.add(ws2.cell(r, col))
    set_widths(ws2, {1: 8, 2: 22, 3: 32, 4: 28, 5: 12, 6: 12, 7: 14})

    # --- Log ---
    ws3 = wb.create_sheet("Log Sesi")
    lh = ["Tanggal", "Tester", "Browser", "Viewport", "Bahasa", "Catatan"]
    for c, h in enumerate(lh, 1):
        ws3.cell(1, c, h)
    style_header_row(ws3, 1, len(lh))
    for r in range(2, 22):
        for c in range(1, len(lh) + 1):
            ws3.cell(r, c, "")
    set_widths(ws3, {1: 12, 2: 16, 3: 14, 4: 14, 5: 10, 6: 40})

    # --- Bug ---
    ws4 = wb.create_sheet("Bug")
    bh = ["ID", "Halaman", "Langkah", "Harapan", "Aktual", "Screenshot / link", "Status"]
    for c, h in enumerate(bh, 1):
        ws4.cell(1, c, h)
    style_header_row(ws4, 1, len(bh))
    dv_status = DataValidation(type="list", formula1='"Open,Fixed,Won\'t fix"', allow_blank=True)
    ws4.add_data_validation(dv_status)
    for r in range(2, 52):
        for c in range(1, len(bh) + 1):
            ws4.cell(r, c, "")
        dv_status.add(ws4.cell(r, 7))
    set_widths(ws4, {1: 8, 2: 14, 3: 36, 4: 24, 5: 24, 6: 20, 7: 12})

    wb.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()