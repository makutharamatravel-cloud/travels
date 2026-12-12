"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  syncPackagePricing,
  type PricingTouch,
} from "@/lib/booking/packages-pricing-sync";
import { AdminToggle } from "@/components/admin/AdminToggle";
import { GuestFavoritesOrderPanel } from "@/components/admin/GuestFavoritesOrderPanel";
import { PackageFeaturesField } from "@/components/admin/PackageFeaturesField";
import { PackagePageContentFields } from "@/components/admin/PackagePageContentFields";
import { PackageHeroCropModal } from "@/components/admin/PackageHeroCropModal";
import {
  type Row,
  isTruthyActive,
  isTruthyPopular,
} from "@/components/admin/guest-favorites-utils";
import {
  ADMIN_DURATION_OPTIONS,
  defaultDurationLabelForBucket,
  readDurationBucket,
  type AdminDurationBucket,
} from "@/lib/admin/package-duration";
import { ensureUniquePackageSlug, slugifyPackageTitle } from "@/lib/admin/package-slug";
import { splitPipeList } from "@/lib/pipe-list";
import { parseIdrAmount } from "@/lib/pricing/parse-idr";
import { ADULT_TIER_CODES, ADULT_TIER_LABELS } from "@/lib/pricing/tier-codes";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import {
  defaultCardTierCode,
  discountVersusBase,
  formatDiscountPercent,
  hasTierPricing,
  listedCardTierPrice,
  type PackageTierTable,
} from "@/lib/pricing/tier-prices";
import {
  collapseToSingleLocale,
  compactPackagePageFields,
  validatePackagePageContent,
  withPageSeed,
  type PackagePageSeed,
} from "@/lib/tours/package-page-content";

type EditorTab = "package" | "home-order";

type FieldDef = {
  key: string;
  label: string;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
};

const SECTIONS: { id: string; title: string; hint?: string; fields: FieldDef[] }[] = [
  {
    id: "core",
    title: "Paket",
    hint: "Cukup satu bahasa. Teks ini tampil di situs, dan bahasa lain diterjemahkan otomatis.",
    fields: [],
  },
  {
    id: "home",
    title: "Guest favorites (home)",
    hint: "Nyalakan switch untuk tampil di homepage. Urutan atur di tab «Urutan home». Foto pakai upload di atas.",
    fields: [],
  },
  {
    id: "pricing",
    title: "Harga & kartu",
    hint: "Pilih harga yang tampil di kartu tamu. Angka harganya diubah di menu Prices.",
    fields: [
      { key: "rating", label: "Rating", placeholder: "4.9" },
      { key: "review_count", label: "Jumlah ulasan", placeholder: "86" },
      { key: "location", label: "Lokasi", placeholder: "Jakarta" },
    ],
  },
];

type AdminTier = {
  adult: Partial<Record<AdultTierCode, string>>;
  childFlatIdr: string;
  extras?: { code: string; label: string; minPax: string; maxPax: string; priceIdr: string }[];
};

function toTierTable(tier: AdminTier): PackageTierTable {
  const adult: PackageTierTable["adult"] = {};
  for (const code of ADULT_TIER_CODES) {
    const amount = parseIdrAmount(tier.adult[code] ?? "");
    if (amount > 0) adult[code] = amount;
  }
  return {
    adult,
    childFlatIdr: parseIdrAmount(tier.childFlatIdr),
    extras: (tier.extras ?? []).map((extra) => ({
      code: extra.code,
      label: extra.label,
      minAdults: Number.parseInt(extra.minPax, 10) || 1,
      maxAdults: extra.maxPax.trim() ? Number.parseInt(extra.maxPax, 10) || null : null,
      priceIdr: parseIdrAmount(extra.priceIdr),
    })),
  };
}

function TierDiscountTable({
  tier,
  selected,
  onSelect,
}: {
  tier?: AdminTier;
  selected: string;
  onSelect: (code: string) => void;
}) {
  const base = parseIdrAmount(tier?.adult.solo);
  const rows = [
    ...ADULT_TIER_CODES.map((code) => ({
      key: code,
      label: ADULT_TIER_LABELS[code],
      price: tier?.adult[code] ?? "",
      base: code === "solo",
    })),
    ...(tier?.extras ?? []).map((extra) => ({
      key: extra.code,
      label: `${extra.label} (${extra.minPax}–${extra.maxPax || "…"} pax)`,
      price: extra.priceIdr,
      base: false,
    })),
  ].filter((row) => parseIdrAmount(row.price) > 0);
  const childPriced = parseIdrAmount(tier?.childFlatIdr) > 0;
  const table = tier ? toTierTable(tier) : null;
  const fallback = table && hasTierPricing(table) ? defaultCardTierCode(table) : "";
  const chosen =
    table && listedCardTierPrice(table, selected) > 0 ? selected : fallback;

  if (!tier || (rows.length === 0 && !childPriced)) {
    return (
      <p className="mt-3 text-xs text-charcoal/50">
        Paket ini belum punya harga tier. Isi dulu di menu Prices.
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-left text-xs text-charcoal/55">
            <th className="py-2 pr-3 font-medium">Tampil di kartu</th>
            <th className="py-2 pr-4 font-medium">Tier</th>
            <th className="py-2 pr-4 font-medium">Harga</th>
            <th className="py-2 font-medium">Diskon</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const percent = row.base ? null : discountVersusBase(base, parseIdrAmount(row.price));
            const active = chosen === row.key;
            return (
              <tr key={row.key} className={`border-b border-stone-100 ${active ? "bg-gold/10" : ""}`}>
                <td className="py-2 pr-3">
                  <input
                    type="radio"
                    name="card-price-tier"
                    checked={active}
                    aria-label={`Tampilkan ${row.label} di kartu tamu`}
                    onChange={() => onSelect(row.key)}
                  />
                </td>
                <td className="py-2 pr-4">{row.label}</td>
                <td className="py-2 pr-4 font-mono text-xs">
                  Rp {parseIdrAmount(row.price).toLocaleString("id-ID")}
                </td>
                <td className="py-2 font-medium text-charcoal/70">
                  {row.base ? "Harga dasar" : percent == null ? "—" : percent === 0 ? "0%" : formatDiscountPercent(percent)}
                </td>
              </tr>
            );
          })}
          {childPriced ? (
            <tr className={chosen === "child" ? "bg-gold/10" : ""}>
              <td className="py-2 pr-3">
                <input
                  type="radio"
                  name="card-price-tier"
                  checked={chosen === "child"}
                  aria-label="Tampilkan harga anak di kartu tamu"
                  onChange={() => onSelect("child")}
                />
              </td>
              <td className="py-2 pr-4">Anak</td>
              <td className="py-2 pr-4 font-mono text-xs">
                Rp {parseIdrAmount(tier.childFlatIdr).toLocaleString("id-ID")}
              </td>
              <td className="py-2 text-charcoal/40">—</td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] leading-relaxed text-charcoal/50">
        Kartu di situs menampilkan harga yang dipilih. Kalau lebih murah dari 1 pax, harga 1 pax
        dicoret dan diskonnya ikut. Simpan paket supaya perubahan tampil.
      </p>
    </div>
  );
}

function emptyRow(): Row {
  return {
    slug: "",
    title_en: "",
    active: "true",
    popular: "false",
    duration_bucket: "half",
    duration_label: defaultDurationLabelForBucket("half"),
  };
}

function resolvePackageSlug(
  draft: Row,
  allRows: Row[],
  originalSlug: string | null,
  slugLocked: boolean,
): string {
  const existingSlugs = allRows.map((r) => r.slug).filter(Boolean) as string[];
  const except = originalSlug ?? undefined;
  if (draft.slug?.trim() && slugLocked) {
    return draft.slug.trim();
  }
  if (draft.slug?.trim() && !slugLocked) {
    return ensureUniquePackageSlug(draft.slug.trim(), existingSlugs, except);
  }
  const fromTitle = slugifyPackageTitle(draft.title_en ?? "");
  return ensureUniquePackageSlug(fromTitle, existingSlugs, except);
}

const PRICING_KEYS = new Set(["price_display", "price_compare_at", "discount_percent"]);

const CUSTOM_HOME_KEYS = new Set(["popular", "popular_rank", "hero_image_url", "active"]);
const CUSTOM_PRICING_KEYS = new Set(["duration_bucket", "duration_label"]);

export function PackagesEditor({
  rows: sourceRows,
  heroPreviews,
  pageSeeds = {},
}: {
  rows: Row[];
  heroPreviews: Record<string, string | null>;
  pageSeeds?: Record<string, PackagePageSeed>;
}) {
  const router = useRouter();
  const [hiddenSlugs, setHiddenSlugs] = useState<string[]>([]);
  const rows = sourceRows.filter((row) => !hiddenSlugs.includes(row.slug ?? ""));
  const [selected, setSelected] = useState<string | null>(rows[0]?.slug ?? null);
  const [originalSlug, setOriginalSlug] = useState<string | null>(rows[0]?.slug ?? null);
  const [draft, setDraft] = useState<Row>(() =>
    collapseToSingleLocale(withPageSeed({ ...(rows[0] ?? emptyRow()) }, pageSeeds)),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<EditorTab>("package");
  const [slugLocked, setSlugLocked] = useState(Boolean(rows[0]?.slug));
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSource, setCropSource] = useState<File | string | null>(null);
  const [uploadTarget, setUploadTarget] = useState<"hero" | "gallery">("hero");
  const [tiersBySlug, setTiersBySlug] = useState<
    Record<
      string,
      {
        adult: Partial<Record<AdultTierCode, string>>;
        childFlatIdr: string;
        extras?: { code: string; label: string; minPax: string; maxPax: string; priceIdr: string }[];
      }
    >
  >({});

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/package-tiers", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as { ok?: boolean; tiersBySlug?: typeof tiersBySlug };
        if (!res.ok || data.ok === false) throw new Error("tiers");
        return data;
      })
      .then((data) => {
        if (!cancelled) setTiersBySlug(data.tiersBySlug ?? {});
      })
      .catch(() => {
        if (!cancelled) setTiersBySlug({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featureItems = useMemo(() => splitPipeList(draft.features ?? ""), [draft.features]);

  function pick(slug: string | null, row?: Row) {
    setSelected(slug);
    setOriginalSlug(slug);
    setDraft(collapseToSingleLocale(withPageSeed({ ...(row ?? emptyRow()) }, pageSeeds)));
    setSlugLocked(Boolean(slug));
    setMessage(null);
  }

  function setTitleEn(value: string) {
    setDraft((prev) => {
      const next: Row = { ...prev, title_en: value };
      if (!slugLocked) {
        const slugs = rows.map((r) => r.slug).filter(Boolean) as string[];
        next.slug = ensureUniquePackageSlug(
          slugifyPackageTitle(value),
          slugs,
          originalSlug ?? undefined,
        );
      }
      return next;
    });
  }

  function setFeatures(items: string[]) {
    setDraft((prev) => ({
      ...prev,
      features: items.map((s) => s.trim()).filter(Boolean).join("|"),
    }));
  }

  const durationBucket = readDurationBucket(draft);

  function setDurationBucket(bucket: AdminDurationBucket) {
    const defaultLabel = defaultDurationLabelForBucket(bucket);
    setDraft((prev) => {
      const prevDefaultHalf = defaultDurationLabelForBucket("half");
      const prevDefaultFull = defaultDurationLabelForBucket("full");
      const currentLabel = prev.duration_label?.trim();
      const replaceLabel =
        !currentLabel || currentLabel === prevDefaultHalf || currentLabel === prevDefaultFull;
      return {
        ...prev,
        duration_bucket: bucket,
        duration_label: replaceLabel ? defaultLabel : (prev.duration_label ?? defaultLabel),
      };
    });
  }

  const slugRenamed =
    Boolean(originalSlug) && draft.slug.trim() !== "" && draft.slug.trim() !== originalSlug;

  const heroPreview = useMemo(() => {
    if (!draft.slug) return null;
    if (draft.hero_image_url?.toLowerCase() === "none") return null;
    if (draft.hero_image_url?.startsWith("http") || draft.hero_image_url?.startsWith("/journeys/")) {
      return draft.hero_image_url;
    }
    return heroPreviews[draft.slug] ?? null;
  }, [draft.slug, draft.hero_image_url, heroPreviews]);

  function setPopularOn(enabled: boolean) {
    setDraft((prev) => {
      const next: Row = { ...prev, popular: enabled ? "true" : "false" };
      if (enabled && !prev.popular_rank?.trim()) {
        const count = rows.filter((r) => r.slug !== prev.slug && isTruthyPopular(r.popular)).length;
        next.popular_rank = String(count + 1);
      }
      return next;
    });
  }

  async function saveHomeOrder(orderedSlugs: string[]) {
    setBusy(true);
    setMessage(null);
    try {
      for (let i = 0; i < orderedSlugs.length; i++) {
        const slug = orderedSlugs[i];
        const row = rows.find((r) => r.slug === slug);
        if (!row) continue;
        const res = await fetch("/api/admin/packages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...row,
            popular: "true",
            popular_rank: String(i + 1),
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          throw new Error(data.error ?? "Gagal menyimpan urutan.");
        }
      }
      setMessage("Urutan Guest favorites tersimpan.");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Gagal menyimpan urutan.");
    } finally {
      setBusy(false);
    }
  }

  function setField(key: string, value: string) {
    setDraft((prev) => {
      if (PRICING_KEYS.has(key)) {
        const synced = syncPackagePricing(
          {
            price_display: prev.price_display ?? "",
            price_compare_at: prev.price_compare_at ?? "",
            discount_percent: prev.discount_percent ?? "",
          },
          key as PricingTouch,
          value,
        );
        return { ...prev, ...synced };
      }
      return { ...prev, [key]: value };
    });
  }

  async function save() {
    if (!draft.title_en?.trim()) {
      setMessage("Judul wajib diisi.");
      return;
    }
    const slug = resolvePackageSlug(draft, rows, originalSlug, slugLocked);
    if (!slug) {
      setMessage("Tidak bisa membuat URL dari judul.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const packageRow: Row = {
      ...draft,
      features: featureItems.join("|"),
    };
    const single = collapseToSingleLocale(packageRow);
    const pageFields = compactPackagePageFields(single);
    const pageError = validatePackagePageContent({
      ...single,
      ...pageFields,
    });
    if (pageError) {
      setMessage(pageError);
      setBusy(false);
      return;
    }
    const slugRenamedSave = Boolean(originalSlug) && originalSlug !== slug;
    if (
      slugRenamedSave &&
      !confirm(
        `Ganti slug "${originalSlug}" → "${slug}"?\n\nURL lama (/journeys/${originalSlug}) tidak akan berlaku lagi.`,
      )
    ) {
      setBusy(false);
      return;
    }
    const tierRaw = tiersBySlug[slug];
    const tierTable = tierRaw ? toTierTable(tierRaw) : null;
    const requestedTier = (single.card_price_tier ?? "").trim();
    const cardPriceTier =
      tierTable && hasTierPricing(tierTable)
        ? listedCardTierPrice(tierTable, requestedTier) > 0
          ? requestedTier
          : defaultCardTierCode(tierTable)
        : requestedTier;
    const res = await fetch("/api/admin/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...single,
        slug,
        card_price_tier: cardPriceTier,
        duration_bucket: durationBucket,
        duration_label:
          draft.duration_label?.trim() || defaultDurationLabelForBucket(durationBucket),
        cta: "",
        ...pageFields,
        previous_slug: originalSlug && rows.some((r) => r.slug === originalSlug) ? originalSlug : undefined,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    setMessage("Tersimpan ke Google Sheets.");
    setSelected(slug);
    setOriginalSlug(slug);
    setDraft((prev) => ({ ...prev, slug, card_price_tier: cardPriceTier }));
    setSlugLocked(true);
    router.refresh();
  }

  async function remove() {
    const slug = draft.slug?.trim();
    if (!slug || !confirm(`Hapus paket "${slug}" dari Sheet?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/packages?slug=${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setMessage(data?.error ?? "Gagal menghapus.");
        return;
      }
      setHiddenSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
      setMessage("Paket dihapus.");
      router.refresh();
      pick(null, emptyRow());
    } catch {
      setMessage("Gagal menghapus.");
    } finally {
      setBusy(false);
    }
  }

  const galleryUrls = useMemo(
    () => splitPipeList(draft.gallery_image_urls ?? ""),
    [draft.gallery_image_urls],
  );

  const slideUrls = useMemo(() => {
    const seen = new Set<string>();
    const images: string[] = [];
    for (const url of heroPreview ? [heroPreview, ...galleryUrls] : galleryUrls) {
      const key = url.split("?")[0] ?? url;
      if (seen.has(key)) continue;
      seen.add(key);
      images.push(url);
    }
    return images;
  }, [galleryUrls, heroPreview]);

  function openCropWithFile(file: File, target: "hero" | "gallery" = "hero") {
    setUploadTarget(target);
    setCropSource(file);
    setCropOpen(true);
  }

  function openCropWithCurrentHero() {
    if (!heroPreview) return;
    setUploadTarget("hero");
    setCropSource(heroPreview);
    setCropOpen(true);
  }

  async function uploadHero(file: File) {
    const slug = draft.slug?.trim() || resolvePackageSlug(draft, rows, originalSlug, slugLocked);
    if (!slug) {
      setMessage("Isi judul dulu — URL paket dibuat otomatis.");
      return;
    }
    if (!draft.slug?.trim()) {
      setDraft((p) => ({ ...p, slug }));
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("slug", slug);
      form.set("file", file);
      const res = await fetch("/api/admin/packages/image", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        hero_image_url?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setMessage(data?.error ?? "Upload gagal.");
        return;
      }
      setDraft((p) => ({ ...p, hero_image_url: data.hero_image_url ?? "" }));
      setMessage("Foto utama di-upload.");
      router.refresh();
    } catch {
      setMessage("Upload gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadGallery(file: File) {
    const slug = draft.slug?.trim();
    if (!slug) {
      setMessage("Simpan judul paket dulu, lalu tambah foto.");
      return;
    }
    const used = (heroPreview ? 1 : 0) + galleryUrls.length;
    if (used >= 8) {
      setMessage("Maksimal 8 foto.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("slug", slug);
      form.set("role", "gallery");
      form.set("file", file);
      const res = await fetch("/api/admin/packages/image", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        gallery_image_urls?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setMessage(data?.error ?? "Upload gagal.");
        return;
      }
      setDraft((p) => ({ ...p, gallery_image_urls: data.gallery_image_urls ?? "" }));
      setMessage("Foto carousel ditambahkan.");
      router.refresh();
    } catch {
      setMessage("Upload gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function moveSlide(index: number, dir: -1 | 1) {
    const slug = draft.slug?.trim();
    const nextIndex = index + dir;
    if (!slug || nextIndex < 0 || nextIndex >= slideUrls.length) return;
    const order = [...slideUrls];
    const [item] = order.splice(index, 1);
    if (!item) return;
    order.splice(nextIndex, 0, item);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/packages/image", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, order }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        hero_image_url?: string;
        gallery_image_urls?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setMessage(data?.error ?? "Gagal mengubah urutan.");
        return;
      }
      setDraft((prev) => ({
        ...prev,
        hero_image_url: data.hero_image_url ?? prev.hero_image_url,
        gallery_image_urls: data.gallery_image_urls ?? "",
      }));
      setMessage("Urutan carousel disimpan.");
      router.refresh();
    } catch {
      setMessage("Gagal mengubah urutan.");
    } finally {
      setBusy(false);
    }
  }

  async function removeGallery(url: string) {
    if (!draft.slug) return;
    setBusy(true);
    const res = await fetch(
      `/api/admin/packages/image?slug=${encodeURIComponent(draft.slug)}&role=gallery&url=${encodeURIComponent(url)}`,
      { method: "DELETE" },
    );
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; gallery_image_urls?: string; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menghapus foto.");
      return;
    }
    setDraft((p) => ({ ...p, gallery_image_urls: data.gallery_image_urls ?? "" }));
    setMessage("Foto carousel dihapus.");
    router.refresh();
  }

  async function excludeHero() {
    if (!draft.slug || !confirm("Sembunyikan foto utama dan semua foto carousel paket ini?")) return;
    setBusy(true);
    await fetch(`/api/admin/packages/image?slug=${encodeURIComponent(draft.slug)}`, { method: "DELETE" });
    setBusy(false);
    setDraft((p) => ({ ...p, hero_image_url: "none", gallery_image_urls: "" }));
    router.refresh();
  }

  function downloadHero() {
    if (!draft.slug) return;
    window.open(`/api/admin/packages/image?slug=${encodeURIComponent(draft.slug)}`, "_blank");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="rounded-lg border border-stone-200/90 bg-white p-3 shadow-sm">
        <button
          type="button"
          className="mb-2 w-full rounded-md border border-dashed border-stone-300 py-2 text-xs font-medium text-charcoal/70 hover:bg-stone-50"
          onClick={() => pick(null, emptyRow())}
        >
          + Paket baru
        </button>
        <ul className="max-h-[28rem] space-y-0.5 overflow-y-auto text-sm">
          {rows.map((r) => (
            <li key={r.slug}>
              <button
                type="button"
                onClick={() => pick(r.slug, r)}
                className={`w-full rounded-md px-2 py-1.5 text-left ${
                  selected === r.slug ? "bg-charcoal text-white" : "hover:bg-stone-100"
                }`}
              >
                {r.title_en || r.title_id || r.slug}
                {isTruthyPopular(r.popular) ? (
                  <span className="ml-1 text-gold" title="Popular home">
                    ★
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-4">
        <div
          className="flex flex-wrap gap-1 rounded-lg border border-stone-200 bg-stone-100/80 p-1"
          role="tablist"
          aria-label="Mode editor paket"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "package"}
            onClick={() => setTab("package")}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === "package" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/60 hover:text-charcoal"
            }`}
          >
            Edit paket
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "home-order"}
            onClick={() => setTab("home-order")}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === "home-order" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/60 hover:text-charcoal"
            }`}
          >
            Urutan home
          </button>
        </div>

        {tab === "home-order" ? (
          <>
            <GuestFavoritesOrderPanel rows={rows} busy={busy} onSaveOrder={saveHomeOrder} />
            {message ? <p className="text-sm text-gold">{message}</p> : null}
          </>
        ) : null}

        {tab === "package" ? (
      <form
        className="space-y-5 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <p className="text-sm text-charcoal/55">
          Disinkronkan ke tab <strong>packages</strong>. Cukup isi sekali. Teks yang sama tampil di situs, dan bahasa
          selain Inggris serta Indonesia diterjemahkan lewat pilihan bahasa di header.
        </p>

        <div className="rounded-lg border border-stone-100 bg-stone-50/80 p-4">
          <p className="text-xs font-medium text-charcoal/70">Foto kartu & halaman detail</p>
          <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
            Satu foto utama cukup untuk kartu dan halaman detail. Tambah foto kalau mau carousel di halaman paket.
            Kartu tamu tetap memakai foto utama. <strong>Sembunyikan foto</strong> menghapus foto utama dan carousel.
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row">
            <div className="relative aspect-[16/9] w-full max-w-xs overflow-hidden rounded-md border border-stone-200 bg-stone-200">
              {heroPreview ? (
                <Image
                  key={heroPreview}
                  src={heroPreview}
                  alt=""
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <span className="flex h-full items-center justify-center text-xs text-charcoal/45">No hero</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2 self-start text-sm">
              <label className="cursor-pointer rounded-md bg-charcoal px-3 py-2 text-white">
                Upload / replace
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) openCropWithFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                className="rounded-md border px-3 py-2 disabled:opacity-40"
                disabled={!heroPreview || busy}
                onClick={openCropWithCurrentHero}
              >
                Sesuaikan crop
              </button>
              <button
                type="button"
                className="rounded-md border px-3 py-2 disabled:opacity-40"
                disabled={!heroPreview || busy}
                onClick={downloadHero}
              >
                Download
              </button>
              <button
                type="button"
                className="rounded-md border border-red-200 px-3 py-2 text-red-800"
                disabled={!draft.slug || busy}
                onClick={excludeHero}
              >
                Sembunyikan foto
              </button>
            </div>
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-xs font-medium text-charcoal/55 hover:text-charcoal">
              Lanjutan: pakai URL foto eksternal
            </summary>
            <label className="mt-2 block">
              <span className="text-xs text-charcoal/55">URL lengkap (https://…) — kosongkan jika pakai upload</span>
              <input
                className="input-admin mt-1 w-full font-mono text-xs"
                value={
                  draft.hero_image_url?.toLowerCase() === "none"
                    ? ""
                    : draft.hero_image_url?.startsWith("http") || draft.hero_image_url?.startsWith("/journeys/")
                      ? (draft.hero_image_url ?? "")
                      : ""
                }
                onChange={(e) => setField("hero_image_url", e.target.value)}
                placeholder="https://…"
              />
            </label>
          </details>

          <div className="mt-4 border-t border-stone-200/80 pt-4">
            <p className="text-xs font-medium text-charcoal/70">Foto carousel</p>
            <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
              Opsional. Kosongkan kalau cukup satu foto. Kalau foto utama belum ada, foto pertama yang
              ditambah menjadi foto utama. Geser kiri atau kanan untuk mengatur urutan. Nomor 1 tampil
              duluan dan dipakai di kartu tamu. Maksimal 8 foto.
            </p>
            {slideUrls.length > 1 ? (
              <ul className="mt-3 flex flex-wrap gap-3">
                {slideUrls.map((url, index) => (
                  <li key={url} className="w-36">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-md border border-stone-200 bg-stone-200">
                      <Image src={url} alt="" fill className="object-cover" unoptimized />
                      <span className="absolute top-1 left-1 rounded bg-charcoal/80 px-1.5 py-0.5 text-[10px] text-white">
                        {index + 1}
                      </span>
                    </div>
                    <div className="mt-1 flex gap-2">
                      <button
                        type="button"
                        className="text-[10px] font-semibold text-charcoal/55 disabled:opacity-30"
                        disabled={busy || index === 0}
                        onClick={() => moveSlide(index, -1)}
                      >
                        Kiri
                      </button>
                      <button
                        type="button"
                        className="text-[10px] font-semibold text-charcoal/55 disabled:opacity-30"
                        disabled={busy || index === slideUrls.length - 1}
                        onClick={() => moveSlide(index, 1)}
                      >
                        Kanan
                      </button>
                    </div>
                    {index > 0 ? (
                      <button
                        type="button"
                        className="mt-1 text-xs text-red-800 disabled:opacity-40"
                        disabled={busy}
                        onClick={() => removeGallery(url)}
                      >
                        Hapus
                      </button>
                    ) : (
                      <p className="mt-1 text-[10px] text-charcoal/45">Foto kartu</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] text-charcoal/45">Belum ada foto tambahan.</p>
            )}
            <label className="mt-3 inline-flex cursor-pointer rounded-md border border-charcoal px-3 py-2 text-sm text-charcoal">
              Tambah foto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={busy || (heroPreview ? 1 : 0) + galleryUrls.length >= 8}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) openCropWithFile(f, "gallery");
                  e.target.value = "";
                }}
              />
            </label>
            {message ? (
              <p className={`mt-3 text-sm ${/gagal|dulu|maksimal|wajib|invalid|too large/i.test(message) ? "text-red-800" : "text-gold"}`}>
                {message}
              </p>
            ) : null}
          </div>
        </div>

        {SECTIONS.map((section) => (
          <fieldset
            key={section.id}
            className="rounded-lg border border-stone-200/80 p-5 sm:p-6"
          >
            <legend className="px-1.5 font-sans text-xs font-semibold tracking-wide text-charcoal uppercase">
              {section.title}
            </legend>
            {section.hint ? (
              <p className="mb-5 text-[11px] leading-relaxed text-charcoal/50">{section.hint}</p>
            ) : null}
            {section.id === "core" ? (
              <>
                <div className="mb-3 space-y-3 sm:col-span-2">
                  <AdminToggle
                    checked={isTruthyActive(draft.active)}
                    onChange={(on) => setField("active", on ? "true" : "false")}
                    label="Paket aktif"
                    description="Tampil di daftar Tours & halaman detail. Mati = paket disembunyikan dari situs (admin tetap bisa edit)."
                    disabled={busy}
                  />
                </div>
                <div className="mb-3 grid gap-3 sm:col-span-2 sm:grid-cols-2">
                  <label className="block text-sm sm:col-span-2">
                    <span className="text-xs text-charcoal/55">Judul *</span>
                    <input
                      className="input-admin mt-1 w-full"
                      value={draft.title_en ?? ""}
                      onChange={(e) => setTitleEn(e.target.value)}
                      required
                      placeholder="Jakarta City Half Day Tour"
                    />
                  </label>
                  <div className="rounded-md border border-stone-200 bg-stone-50/90 px-3 py-2.5 sm:col-span-2">
                    <p className="text-xs text-charcoal/55">Alamat di website</p>
                    <p className="mt-1 font-mono text-sm text-charcoal">
                      /journeys/{draft.slug?.trim() || "…"}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-charcoal/45">
                      Dibuat otomatis dari judul. Tombol booking di situs mengikuti bahasa tamu (bukan diisi di sini).
                    </p>
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-xs font-medium text-charcoal/55 hover:text-charcoal">
                        Lanjutan: ubah slug URL
                      </summary>
                      <input
                        className="input-admin mt-2 w-full font-mono text-xs"
                        value={draft.slug ?? ""}
                        onChange={(e) => {
                          setSlugLocked(true);
                          setField("slug", e.target.value);
                        }}
                        placeholder="jakarta-half-day"
                      />
                    </details>
                  </div>
                  <label className="block text-sm sm:col-span-2">
                    <span className="text-xs text-charcoal/55">Deskripsi / overview *</span>
                    <textarea
                      className="input-admin mt-1 w-full resize-y"
                      rows={3}
                      value={draft.description_en ?? ""}
                      onChange={(e) => setField("description_en", e.target.value)}
                    />
                  </label>
                  <PackageFeaturesField
                    items={featureItems}
                    onChange={setFeatures}
                    disabled={busy}
                    label="Yang termasuk *"
                    hint="Satu poin per bullet di halaman tur."
                    placeholder="Jemput hotel di Jakarta"
                  />
                  <div className="sm:col-span-2">
                    <PackagePageContentFields
                      stopsJson={draft.stops_json ?? ""}
                      excludesEn={draft.excludes_en ?? ""}
                      faqJson={draft.faq_json ?? ""}
                      disabled={busy}
                      onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                    />
                  </div>
                </div>
              </>
            ) : null}
            {section.id === "pricing" ? (
              <div className="mb-6 space-y-5 rounded-lg border border-stone-100 bg-stone-50/60 p-4 sm:p-5">
                <label className="block text-sm">
                  <span className="text-xs font-medium text-charcoal/60">Jenis durasi *</span>
                  <p className="mt-1 text-[10px] leading-relaxed text-charcoal/45">
                    Dipakai filter Half day / Full day di situs dan ikon kartu tour.
                  </p>
                  <select
                    className="input-admin mt-2.5 block w-full max-w-sm"
                    value={durationBucket}
                    disabled={busy}
                    onChange={(e) => setDurationBucket(e.target.value as AdminDurationBucket)}
                  >
                    {ADMIN_DURATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.defaultLabel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block border-t border-stone-200/80 pt-5 text-sm">
                  <span className="text-xs font-medium text-charcoal/60">Teks durasi di kartu</span>
                  <input
                    className="input-admin mt-2.5 block w-full max-w-md"
                    value={draft.duration_label ?? ""}
                    disabled={busy}
                    onChange={(e) => setField("duration_label", e.target.value)}
                    placeholder={defaultDurationLabelForBucket(durationBucket)}
                  />
                  <p className="mt-2 text-[10px] leading-relaxed text-charcoal/45">
                    Contoh: «4 hours» tetap boleh. Filter di website mengikuti Half / Full day di atas.
                  </p>
                </label>
                <div className="border-t border-stone-200/80 pt-5">
                  <p className="text-sm text-charcoal/70">
                    Pilih satu harga yang tampil di kartu tamu. Mau ubah angkanya, edit di menu{" "}
                    <Link href="/admin/pricing" className="font-medium text-charcoal underline">
                      Prices
                    </Link>
                    .
                  </p>
                  <label className="mt-4 block text-sm">
                    <span className="text-xs font-medium text-charcoal/60">Paket</span>
                    <select
                      className="input-admin mt-2 block w-full max-w-md"
                      value={rows.some((row) => row.slug === draft.slug) ? draft.slug : ""}
                      disabled={busy}
                      onChange={(e) => {
                        const row = rows.find((item) => item.slug === e.target.value);
                        if (row?.slug) pick(row.slug, row);
                      }}
                    >
                      {!rows.some((row) => row.slug === draft.slug) ? (
                        <option value="">Paket baru — simpan dulu, lalu atur harga di Prices</option>
                      ) : null}
                      {rows
                        .filter((row) => row.slug)
                        .map((row) => (
                          <option key={row.slug} value={row.slug}>
                            {row.title_en || row.title_id || row.slug}
                          </option>
                        ))}
                    </select>
                  </label>
                  <TierDiscountTable
                    tier={draft.slug ? tiersBySlug[draft.slug] : undefined}
                    selected={draft.card_price_tier ?? ""}
                    onSelect={(code) => setField("card_price_tier", code)}
                  />
                </div>
              </div>
            ) : null}
            {section.id === "home" ? (
              <div className="space-y-3">
                <AdminToggle
                  checked={isTruthyPopular(draft.popular)}
                  onChange={setPopularOn}
                  label="Tampil di home (Guest favorites)"
                  description="Hanya untuk promosi di beranda (maks. 3 kartu). Paket harus tetap «aktif» — ini bukan pengganti switch aktif."
                  disabled={busy || !isTruthyActive(draft.active)}
                />
                {!isTruthyActive(draft.active) ? (
                  <p className="text-[11px] text-amber-900/80">Nyalakan paket aktif dulu agar bisa ditampilkan di home.</p>
                ) : null}
                {isTruthyPopular(draft.popular) && draft.popular_rank?.trim() ? (
                  <p className="text-[11px] text-charcoal/50">
                    Urutan saat ini: <strong>#{draft.popular_rank}</strong> — ubah dengan drag & drop di tab Urutan
                    home.
                  </p>
                ) : null}
                <button
                  type="button"
                  className="text-xs font-medium text-charcoal underline decoration-stone-300 underline-offset-2 hover:text-gold"
                  onClick={() => setTab("home-order")}
                >
                  Buka urutan kartu di homepage →
                </button>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {section.fields
                .filter(
                  (field) => !CUSTOM_HOME_KEYS.has(field.key) && !CUSTOM_PRICING_KEYS.has(field.key),
                )
                .map((field) => (
                <label
                  key={field.key}
                  className={`block text-sm ${field.multiline ? "sm:col-span-2" : ""}`}
                >
                  <span className="text-xs text-charcoal/55">
                    {field.label}
                    {field.required ? " *" : ""}
                  </span>
                  {field.multiline ? (
                    <textarea
                      className="input-admin mt-1 w-full resize-y"
                      rows={3}
                      value={draft[field.key] ?? ""}
                      onChange={(e) => setField(field.key, e.target.value)}
                      required={field.required}
                      placeholder={field.placeholder}
                    />
                  ) : (
                    <input
                      className="input-admin mt-1 w-full"
                      value={draft[field.key] ?? ""}
                      onChange={(e) => setField(field.key, e.target.value)}
                      required={field.required}
                      placeholder={field.placeholder}
                    />
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {slugRenamed ? (
          <p className="text-xs text-amber-900">
            Slug berubah → simpan akan update URL ke{" "}
            <code className="font-mono">/journeys/{draft.slug}</code>
          </p>
        ) : null}
        {message ? <p className="text-sm text-gold">{message}</p> : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? "Menyimpan…" : "Simpan ke Sheet"}
          </button>
          {draft.slug && rows.some((r) => r.slug === draft.slug) ? (
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-800 hover:bg-red-50"
            >
              Hapus
            </button>
          ) : null}
        </div>
      </form>
        ) : null}
      </div>

      <PackageHeroCropModal
        open={cropOpen}
        source={cropSource}
        busy={busy}
        initialPresetId={uploadTarget === "gallery" ? "wide" : "card"}
        onClose={() => {
          setCropOpen(false);
          setCropSource(null);
        }}
        onConfirm={async (file) => {
          const target = uploadTarget;
          setCropOpen(false);
          setCropSource(null);
          if (target === "gallery" && heroPreview) await uploadGallery(file);
          else await uploadHero(file);
        }}
      />
    </div>
  );
}