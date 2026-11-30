import json
import re
from pathlib import Path

import openpyxl


def slugify(name: str) -> str:
    s = name.lower().replace("&", "and")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


wb = openpyxl.load_workbook(
    Path(r"d:\Laora\Puppet Characters (1).xlsx"), data_only=True
)
ws = wb["All Puppets"]
characters = []

for row in ws.iter_rows(values_only=True):
    if not row[1] or not str(row[1]).strip().isdigit():
        continue
    no = int(row[1])
    nama = str(row[2] or "").strip()
    symbol = str(row[4] or "").strip()
    desc = str(row[5] or "").strip()
    extra_l = str(row[6] or "").strip() if len(row) > 6 else ""
    extra_r = str(row[7] or "").strip() if len(row) > 7 else ""

    if desc == "-":
        desc = f"{nama} — paired figures from the wayang tradition, often shown together in performance and collection pieces."
    if nama == "Tree of Life" and (extra_l or extra_r):
        parts = [desc]
        if extra_l:
            parts.append("PARADISE SIDE:\n" + re.sub(r"\s+", " ", extra_l))
        if extra_r:
            parts.append("HELL SIDE:\n" + re.sub(r"\s+", " ", extra_r))
        desc = "\n\n".join(parts)

    characters.append(
        {
            "slug": slugify(nama),
            "nama": nama,
            "symbol": symbol,
            "description_en": desc,
            "image_url": "",
            "sort_order": no,
            "active": "true",
        }
    )

pandawa = wb["Pandawa Brothers"]
existing_slugs = {c["slug"] for c in characters}
existing_names = {c["nama"].lower() for c in characters}
sort = len(characters) + 1
aliases = {
    "yudhishthira": "yudistira",
    "bhima": "bima",
    "arjuna": "arjuna",
}

for row in pandawa.iter_rows(min_row=2, values_only=True):
    name = str(row[1] or "").strip()
    if not name:
        continue
    base = name.split("/")[0].strip()
    slug = slugify(base)
    if slug in existing_slugs or slug in aliases:
        continue
    alt = name.split("/")[-1].strip().lower() if "/" in name else ""
    if base.lower() in existing_names or alt in existing_names:
        continue
    symbol = str(row[3] or "").strip()
    desc = str(row[4] or "").strip() or f"{name} — one of the five Pandawa brothers in the Mahabharata epic."
    characters.append(
        {
            "slug": slugify(base),
            "nama": base,
            "symbol": symbol,
            "description_en": desc,
            "image_url": "",
            "sort_order": sort,
            "active": "true",
        }
    )
    sort += 1

out = Path(__file__).parent / "characters-export.json"
out.write_text(json.dumps(characters, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Wrote {len(characters)} characters to {out}")