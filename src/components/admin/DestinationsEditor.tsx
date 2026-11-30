"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DestinationMapPinPicker } from "@/components/admin/DestinationMapPinPicker";
import { DestinationOrderPanel } from "@/components/admin/DestinationOrderPanel";
import { PackageHeroCropModal } from "@/components/admin/PackageHeroCropModal";
import { AdminToggle } from "@/components/admin/AdminToggle";
import { ensureUniquePackageSlug, slugifyPackageTitle } from "@/lib/admin/package-slug";
import type { HomeDestination } from "@/lib/destinations/types";
import { DestinationCityProfileEditor } from "@/components/admin/DestinationCityProfileEditor";
import { mapPositionForSlug } from "@/lib/destinations/map-layout";
import { createCityProfileSkeleton } from "@/lib/destinations/profile-skeleton";
import { mergeProfileForEditor, parseProfileJson } from "@/lib/destinations/profile-json";
import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";

async function readApiJson<T extends Record<string, unknown>>(res: Response): Promise<T & { error?: string }> {
  const text = await res.text();
  if (!text.trim()) {
    return { ok: false, error: `Respons kosong (HTTP ${res.status}). Coba lagi.` } as unknown as T & { error?: string };
  }
  try {
    return JSON.parse(text) as T & { error?: string };
  } catch {
    return { ok: false, error: text.slice(0, 240) || "Respons server tidak valid." } as unknown as T & { error?: string };
  }
}

const EMPTY: HomeDestination = {
  slug: "",
  name: "",
  body: "",
  image: "",
  href: "",
  cta: "View itinerary",
  available: false,
  active: true,
  mapX: 50,
  mapY: 50,
  sortOrder: 1,
};

function toRow(
  d: HomeDestination,
  extra: {
    title_id?: string;
    description_id?: string;
    profile_json_en?: string;
    profile_json_id?: string;
    hero_video_url?: string;
    hero_video_poster?: string;
  } = {},
): Record<string, string> {
  return {
    slug: d.slug,
    title_en: d.name,
    title_id: extra.title_id ?? "",
    description_en: d.body,
    description_id: extra.description_id ?? "",
    profile_json_en: extra.profile_json_en ?? "",
    profile_json_id: extra.profile_json_id ?? "",
    hero_video_url: extra.hero_video_url ?? "",
    hero_video_poster: extra.hero_video_poster ?? "",
    image_url:
      d.image?.trim().toLowerCase() === "none"
        ? "none"
        : d.image?.trim() || "",
    href: d.href?.trim() || `/destination/${d.slug}`,
    cta: d.cta,
    available: d.available ? "true" : "false",
    active: d.active ? "true" : "false",
    sort_order: String(d.sortOrder),
    map_x: String(Number.isFinite(d.mapX) ? d.mapX : 0),
    map_y: String(Number.isFinite(d.mapY) ? d.mapY : 0),
  };
}

type EditorTab = "edit" | "order";

export function DestinationsEditor({
  destinations: initialDestinations,
  imagePreviews,
  sheetRows = [],
}: {
  destinations: HomeDestination[];
  imagePreviews: Record<string, string | null>;
  sheetRows?: Record<string, string>[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState(initialDestinations[0]?.slug ?? "");
  const [originalSlug, setOriginalSlug] = useState(initialDestinations[0]?.slug ?? "");
  const [draft, setDraft] = useState<HomeDestination>(() => initialDestinations[0] ?? { ...EMPTY });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<EditorTab>("edit");
  const [slugLocked, setSlugLocked] = useState(Boolean(initialDestinations[0]?.slug));
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSource, setCropSource] = useState<File | string | null>(null);
  const [imageVersion, setImageVersion] = useState(0);
  const [titleId, setTitleId] = useState("");
  const [descriptionId, setDescriptionId] = useState("");
  const [profileJsonEn, setProfileJsonEn] = useState("");
  const [profileJsonId, setProfileJsonId] = useState("");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");
  const [heroVideoPoster, setHeroVideoPoster] = useState("");

  const imagePreview = useMemo(() => {
    if (!draft.slug) return null;
    if (draft.image?.toLowerCase() === "none") return null;

    const fromSheet = imagePreviews[draft.slug];
    if (fromSheet) return fromSheet;

    const raw = draft.image?.trim();
    if (raw?.startsWith("http") || raw?.startsWith("/destinations/")) {
      return raw.split("?")[0] ?? raw;
    }
    return null;
  }, [draft.slug, draft.image, imagePreviews]);

  const imageSrc = imagePreview
    ? imagePreview.startsWith("http")
      ? imagePreview
      : `${imagePreview}?v=${imageVersion}`
    : null;

  const skeletonEn = useMemo(
    () =>
      createCityProfileSkeleton(
        draft.slug || "draft",
        draft.name,
        draft.body,
        draft.image?.split("?")[0] ?? "",
        "en",
      ),
    [draft.slug, draft.name, draft.body, draft.image],
  );

  const skeletonId = useMemo(
    () =>
      createCityProfileSkeleton(
        draft.slug || "draft",
        titleId || draft.name,
        descriptionId || draft.body,
        draft.image?.split("?")[0] ?? "",
        "id",
      ),
    [draft.slug, draft.name, draft.body, draft.image, titleId, descriptionId],
  );

  const editorProfileEn = useMemo(
    () => mergeProfileForEditor(skeletonEn, parseProfileJson(profileJsonEn)),
    [skeletonEn, profileJsonEn],
  );

  const editorProfileId = useMemo(
    () => mergeProfileForEditor(skeletonId, parseProfileJson(profileJsonId)),
    [skeletonId, profileJsonId],
  );

  useEffect(() => {
    if (!draft.slug) return;
    const resolved = imagePreviews[draft.slug];
    if (!resolved) return;
    if (draft.image?.toLowerCase() === "none") return;
    const hasPath =
      draft.image?.startsWith("/destinations/") ||
      draft.image?.startsWith("http");
    if (!hasPath && resolved) {
      setDraft((prev) => (prev.slug === draft.slug ? { ...prev, image: resolved } : prev));
    }
  }, [imagePreviews, draft.slug, draft.image]);

  function loadSheetExtra(slug: string) {
    const sheet = sheetRows.find((r) => r.slug === slug);
    setTitleId(sheet?.title_id ?? "");
    setDescriptionId(sheet?.description_id ?? "");
    setProfileJsonEn(sheet?.profile_json_en ?? "");
    setProfileJsonId(sheet?.profile_json_id ?? "");
    setHeroVideoUrl(sheet?.hero_video_url ?? "");
    setHeroVideoPoster(sheet?.hero_video_poster ?? "");
  }

  function pick(row: HomeDestination) {
    setSelected(row.slug);
    setOriginalSlug(row.slug);
    setDraft({ ...row });
    loadSheetExtra(row.slug);
    setSlugLocked(Boolean(row.slug));
    setMessage(null);
    setTab("edit");
  }

  function startNew() {
    const nextOrder = initialDestinations.reduce((max, d) => Math.max(max, d.sortOrder), 0) + 1;
    const pos = mapPositionForSlug("new");
    const row: HomeDestination = {
      ...EMPTY,
      sortOrder: nextOrder,
      mapX: pos.x,
      mapY: pos.y,
      href: "",
    };
    setSelected("");
    setOriginalSlug("");
    setDraft(row);
    setTitleId("");
    setDescriptionId("");
    setProfileJsonEn("");
    setProfileJsonId("");
    setHeroVideoUrl("");
    setHeroVideoPoster("");
    setSlugLocked(false);
    setMessage(null);
    setTab("edit");
  }

  function update(patch: Partial<HomeDestination>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function setName(value: string) {
    setDraft((prev) => {
      const next = { ...prev, name: value };
      if (!slugLocked) {
        const slugs = initialDestinations.map((d) => d.slug);
        next.slug = ensureUniquePackageSlug(slugifyPackageTitle(value || "destination"), slugs, originalSlug);
        if (!prev.href || prev.href === `/destination/${prev.slug}`) {
          next.href = `/destination/${next.slug}`;
        }
      }
      return next;
    });
  }

  async function autoEnrichProfile() {
    const slug = resolveSlug();
    if (!draft.name.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/destinations/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          cityNameEn: draft.name,
          cityNameId: titleId || draft.name,
          introEn: draft.body,
          introId: descriptionId || draft.body,
          heroImage: draft.image?.split("?")[0] ?? "",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profileEn?: DestinationCityProfile;
        profileId?: DestinationCityProfile;
        warnings?: string[];
      };
      if (!res.ok || !data.profileEn || !data.profileId) {
        setMessage(data.error ?? "Auto-fill gagal.");
        return;
      }
      setProfileJsonEn(JSON.stringify(data.profileEn, null, 2));
      setProfileJsonId(JSON.stringify(data.profileId, null, 2));
      const warn = data.warnings?.length ? ` ${data.warnings.join(" ")}` : "";
      setMessage(`Profil kota diisi otomatis.${warn}`);
    } catch {
      setMessage("Auto-fill gagal — coba tombol di bawah.");
    } finally {
      setBusy(false);
    }
  }

  function resolveSlug(): string {
    const slugs = initialDestinations.map((d) => d.slug);
    if (slugLocked && draft.slug.trim()) return draft.slug.trim();
    return ensureUniquePackageSlug(slugifyPackageTitle(draft.name || "destination"), slugs, originalSlug);
  }

  async function save() {
    const slug = resolveSlug();
    if (!draft.name.trim()) {
      setMessage("Nama wajib diisi.");
      return;
    }
    if (!slug) {
      setMessage("Slug tidak valid.");
      return;
    }
    if (originalSlug && originalSlug !== slug && !confirm(`Ganti slug «${originalSlug}» → «${slug}»?`)) {
      return;
    }

    setBusy(true);
    setMessage(null);
    const imageForSave =
      draft.image?.trim() && draft.image.toLowerCase() !== "none"
        ? draft.image.split("?")[0]!
        : (imagePreviews[draft.slug] ?? "");
    const payload = toRow(
      { ...draft, slug, image: imageForSave },
      {
        title_id: titleId,
        description_id: descriptionId,
        profile_json_en: profileJsonEn,
        profile_json_id: profileJsonId,
        hero_video_url: heroVideoUrl.trim(),
        hero_video_poster: heroVideoPoster.trim(),
      },
    );
    const res = await fetch("/api/admin/destinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    const data = await readApiJson<{ ok?: boolean; error?: string }>(res);
    if (!res.ok || data.ok === false) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    setMessage("Tersimpan ke tab destinations.");
    setSelected(slug);
    setOriginalSlug(slug);
    setDraft((p) => ({ ...p, slug }));
    setSlugLocked(true);
    router.refresh();
  }

  async function saveOrder(orderedSlugs: string[]) {
    setBusy(true);
    setMessage(null);
    try {
      for (let i = 0; i < orderedSlugs.length; i++) {
        const slug = orderedSlugs[i]!;
        const d = initialDestinations.find((x) => x.slug === slug);
        if (!d) continue;
        const res = await fetch("/api/admin/destinations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toRow({ ...d, sortOrder: i + 1 })),
        });
        const data = await readApiJson<{ ok?: boolean; error?: string }>(res);
        if (!res.ok || data.ok === false) {
          throw new Error(data.error ?? "Gagal menyimpan urutan.");
        }
      }
      setMessage("Urutan destinasi tersimpan.");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Gagal menyimpan urutan.");
    } finally {
      setBusy(false);
    }
  }

  function openCropWithFile(file: File) {
    setCropSource(file);
    setCropOpen(true);
  }

  function openCropWithCurrent() {
    if (!imagePreview) return;
    setCropSource(imagePreview);
    setCropOpen(true);
  }

  async function uploadImage(file: File) {
    const slug = resolveSlug();
    if (!slug) {
      setMessage("Isi nama dulu — slug dibuat otomatis.");
      return;
    }
    if (!draft.slug.trim()) {
      setDraft((p) => ({ ...p, slug }));
    }
    setBusy(true);
    const form = new FormData();
    form.set("slug", slug);
    form.set("file", file);
    const res = await fetch("/api/admin/destinations/image", { method: "POST", body: form });
    setBusy(false);
    const data = await readApiJson<{
      ok?: boolean;
      image_url?: string;
      sheetWarning?: string;
    }>(res);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Upload gagal.");
      return;
    }
    const url = data.image_url ?? "";
    setDraft((p) => ({ ...p, image: url }));
    setImageVersion((v) => v + 1);
    setMessage(
      data.sheetWarning
        ? `Foto tersimpan di server. Sheet belum terupdate: ${data.sheetWarning}`
        : "Foto destinasi di-upload.",
    );
    router.refresh();
  }

  async function hideImage() {
    const slug = draft.slug.trim();
    if (!slug || !confirm("Sembunyikan foto di kartu peta & preview?")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/destinations/image?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    const data = await readApiJson<{ ok?: boolean; sheetWarning?: string }>(res);
    setBusy(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menyembunyikan foto.");
      return;
    }
    setDraft((p) => ({ ...p, image: "none" }));
    router.refresh();
  }

  function downloadImage() {
    const slug = draft.slug.trim();
    if (!slug) return;
    window.open(`/api/admin/destinations/image?slug=${encodeURIComponent(slug)}`, "_blank");
  }

  async function uploadHeroVideo(file: File) {
    const slug = resolveSlug();
    if (!slug) {
      setMessage("Isi nama dulu — slug dibuat otomatis.");
      return;
    }
    if (!draft.slug.trim()) {
      setDraft((p) => ({ ...p, slug }));
    }
    setBusy(true);
    const form = new FormData();
    form.set("slug", slug);
    form.set("file", file);
    const res = await fetch("/api/admin/destinations/hero-video", { method: "POST", body: form });
    setBusy(false);
    const data = await readApiJson<{
      ok?: boolean;
      hero_video_url?: string;
      sheetWarning?: string;
      error?: string;
    }>(res);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Upload video gagal.");
      return;
    }
    const url = data.hero_video_url ?? "";
    setHeroVideoUrl(url);
    setMessage(
      data.sheetWarning
        ? `Video tersimpan di server. Sheet belum terupdate: ${data.sheetWarning}`
        : "Video hero halaman kota di-upload.",
    );
    router.refresh();
  }

  async function disableHeroVideo() {
    const slug = draft.slug.trim();
    if (!slug || !confirm("Nonaktifkan video hero? Halaman kota akan pakai foto saja.")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/destinations/hero-video?slug=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    const data = await readApiJson<{ ok?: boolean; sheetWarning?: string; error?: string }>(res);
    setBusy(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menonaktifkan video.");
      return;
    }
    setHeroVideoUrl("none");
    setMessage(data.sheetWarning ? `Video dihapus. Sheet: ${data.sheetWarning}` : "Video hero dinonaktifkan.");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
      <aside className="rounded-lg border border-stone-200/90 bg-white p-3 shadow-sm">
        <button
          type="button"
          className="mb-2 w-full rounded-md border border-dashed border-stone-300 py-2 text-xs font-medium text-charcoal/70 hover:bg-stone-50"
          onClick={startNew}
        >
          + Destinasi baru
        </button>
        <p className="mb-2 text-[11px] leading-snug text-charcoal/50">
          Peta homepage. <strong>Available</strong> = tamu bisa buka halaman destinasi.
        </p>
        <ul className="max-h-[28rem] space-y-0.5 overflow-y-auto text-sm">
          {initialDestinations.map((d) => (
            <li key={d.slug}>
              <button
                type="button"
                onClick={() => pick(d)}
                className={`w-full rounded-md px-2 py-1.5 text-left ${
                  selected === d.slug && tab === "edit" ? "bg-charcoal text-white" : "hover:bg-stone-100"
                }`}
              >
                {d.name}
                {!d.active ? <span className="text-stone-400"> · off</span> : null}
                {d.active && d.available ? (
                  <span className="ml-1 text-gold" title="Available">
                    ●
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-1 rounded-lg border border-stone-200/90 bg-stone-50/80 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "edit"}
            onClick={() => setTab("edit")}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === "edit" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/60 hover:text-charcoal"
            }`}
          >
            Edit destinasi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "order"}
            onClick={() => setTab("order")}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === "order" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/60 hover:text-charcoal"
            }`}
          >
            Urutan
          </button>
        </div>

        {tab === "order" ? (
          <>
            <DestinationOrderPanel destinations={initialDestinations} busy={busy} onSaveOrder={saveOrder} />
            {message ? <p className="text-sm text-gold">{message}</p> : null}
          </>
        ) : null}

        {tab === "edit" ? (
          <form
            className="space-y-5 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm sm:p-6"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="rounded-lg border border-stone-100 bg-stone-50/80 p-4">
              <p className="text-xs font-medium text-charcoal/70">Foto kartu peta</p>
              <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
                Upload ke folder <code className="text-[10px]">/public/destinations</code>. Sembunyikan bila tanpa foto.
              </p>
              <div className="mt-3 flex flex-col gap-4 sm:flex-row">
                <div className="relative aspect-[16/9] w-full max-w-xs overflow-hidden rounded-md border border-stone-200 bg-stone-200">
                  {imageSrc ? (
                    <Image
                      key={`${draft.slug}-${imageVersion}`}
                      src={imageSrc}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-charcoal/45">No image</span>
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
                    disabled={!imagePreview || busy}
                    onClick={openCropWithCurrent}
                  >
                    Sesuaikan crop
                  </button>
                  <button
                    type="button"
                    className="rounded-md border px-3 py-2 disabled:opacity-40"
                    disabled={!imagePreview || busy}
                    onClick={downloadImage}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-red-200 px-3 py-2 text-red-800 disabled:opacity-40"
                    disabled={!draft.slug || busy}
                    onClick={hideImage}
                  >
                    Sembunyikan foto
                  </button>
                </div>
              </div>
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-xs font-medium text-charcoal/55 hover:text-charcoal">
                  URL foto eksternal
                </summary>
                <label className="mt-2 block">
                  <span className="text-xs text-charcoal/55">https://… atau kosongkan jika pakai upload</span>
                  <input
                    className="input-admin mt-1 w-full font-mono text-xs"
                    value={
                      draft.image?.toLowerCase() === "none"
                        ? ""
                        : draft.image?.startsWith("http")
                          ? draft.image
                          : draft.image?.startsWith("/destinations/")
                            ? ""
                            : (draft.image ?? "")
                    }
                    onChange={(e) => update({ image: e.target.value })}
                    placeholder="https://…"
                  />
                </label>
              </details>
            </div>

            <div className="rounded-lg border border-stone-100 bg-stone-50/80 p-4">
              <p className="text-xs font-medium text-charcoal/70">Video hero halaman kota</p>
              <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
                Background sinematis di <code className="text-[10px]">/destination/[slug]</code>. Upload MP4/WebM ke{" "}
                <code className="text-[10px]">/public/destinations/&#123;slug&#125;-hero.mp4</code>, atau isi URL eksternal
                lalu simpan. Kosongkan kolom URL = pakai default kota (mis. Jakarta aerial). Tulis{" "}
                <code className="text-[10px]">none</code> untuk hanya foto.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <label className="cursor-pointer rounded-md bg-charcoal px-3 py-2 text-white">
                  Upload video hero
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadHeroVideo(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="rounded-md border border-red-200 px-3 py-2 text-red-800 disabled:opacity-40"
                  disabled={!draft.slug || busy}
                  onClick={() => void disableHeroVideo()}
                >
                  Nonaktifkan video
                </button>
              </div>
              <label className="mt-4 block">
                <span className="text-xs text-charcoal/55">hero_video_url</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={heroVideoUrl}
                  onChange={(e) => setHeroVideoUrl(e.target.value)}
                  placeholder="https://… atau /destinations/jakarta-hero.mp4"
                />
              </label>
              <label className="mt-3 block">
                <span className="text-xs text-charcoal/55">hero_video_poster (thumbnail saat video loading)</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={heroVideoPoster}
                  onChange={(e) => setHeroVideoPoster(e.target.value)}
                  placeholder="/hero/jakarta-evening-poster.jpg"
                />
              </label>
            </div>

            {!slugLocked ? (
              <label className="block text-sm">
                <span className="text-xs text-charcoal/55">Slug (URL)</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={draft.slug}
                  onChange={(e) => {
                    const slug = e.target.value.trim().toLowerCase();
                    update({ slug, href: `/destination/${slug}` });
                  }}
                />
              </label>
            ) : (
              <p className="font-mono text-xs text-charcoal/50">slug: {draft.slug}</p>
            )}

            <div className="space-y-3">
              <AdminToggle
                checked={draft.active}
                onChange={(on) => update({ active: on })}
                label="Tampil di situs"
                description="Nonaktif = tidak muncul di peta & daftar destinasi."
                disabled={busy}
              />
              <AdminToggle
                checked={draft.available}
                onChange={(on) => {
                  update({ available: on });
                  if (
                    on &&
                    !profileJsonEn.trim() &&
                    draft.name.trim() &&
                    draft.active &&
                    typeof window !== "undefined" &&
                    window.confirm(
                      "Profil kota masih kosong. Isi otomatis dari Google + template sekarang? (Bisa diedit sebelum simpan.)",
                    )
                  ) {
                    void autoEnrichProfile();
                  }
                }}
                label="Available untuk tamu"
                description="Aktif = halaman kota live. Profil lengkap disimpan di Sheet (bukan hanya Jakarta di kode)."
                disabled={busy || !draft.active}
              />
            </div>

            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Nama</span>
              <input className="input-admin mt-1 w-full" value={draft.name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Nama (English) / deskripsi kartu</span>
              <textarea
                className="input-admin mt-1 w-full resize-y"
                rows={3}
                value={draft.body}
                onChange={(e) => update({ body: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Nama (Bahasa Indonesia)</span>
              <input
                className="input-admin mt-1 w-full"
                value={titleId}
                onChange={(e) => setTitleId(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Deskripsi (Bahasa Indonesia)</span>
              <textarea
                className="input-admin mt-1 w-full resize-y"
                rows={2}
                value={descriptionId}
                onChange={(e) => setDescriptionId(e.target.value)}
              />
            </label>
            <fieldset className="space-y-3 rounded-lg border border-stone-200 p-4">
              <legend className="px-1 text-xs font-semibold tracking-wide text-charcoal/60 uppercase">
                Halaman destinasi (profil lengkap)
              </legend>
              <DestinationCityProfileEditor
                profileEn={editorProfileEn}
                profileId={editorProfileId}
                onChangeEn={setProfileJsonEn}
                onChangeId={setProfileJsonId}
                busy={busy}
                slug={draft.slug || resolveSlug()}
                cityNameEn={draft.name}
                cityNameId={titleId || draft.name}
                introEn={draft.body}
                introId={descriptionId || draft.body}
                heroImage={draft.image?.split("?")[0] ?? ""}
                onMessage={setMessage}
                onSetBusy={setBusy}
              />
            </fieldset>
            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Link halaman (href)</span>
              <input
                className="input-admin mt-1 w-full font-mono text-xs"
                value={draft.href}
                onChange={(e) => update({ href: e.target.value })}
                placeholder="/destination/…"
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-charcoal/55">Teks tombol</span>
              <input className="input-admin mt-1 w-full" value={draft.cta} onChange={(e) => update({ cta: e.target.value })} />
            </label>

            <fieldset className="rounded-lg border border-stone-200/80 p-4">
              <legend className="px-1 text-xs font-semibold tracking-wide text-charcoal/60 uppercase">
                Posisi di peta
              </legend>
              <DestinationMapPinPicker
                mapX={draft.mapX}
                mapY={draft.mapY}
                disabled={busy}
                onChange={(mapX, mapY) => update({ mapX, mapY })}
              />
            </fieldset>

            {message ? <p className="text-sm text-gold">{message}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {busy ? "Menyimpan…" : "Simpan ke Sheet"}
            </button>
          </form>
        ) : null}
      </div>

      <PackageHeroCropModal
        open={cropOpen}
        source={cropSource}
        busy={busy}
        onClose={() => {
          setCropOpen(false);
          setCropSource(null);
        }}
        onConfirm={async (file) => {
          setCropOpen(false);
          setCropSource(null);
          await uploadImage(file);
        }}
      />
    </div>
  );
}