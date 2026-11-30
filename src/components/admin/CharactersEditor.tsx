"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Row = Record<string, string>;

type ImageMeta = {
  previewUrl: string | null;
  excluded: boolean;
  source: string;
};

const FIELDS = [
  ["slug", "Slug", true],
  ["nama", "Nama", true],
  ["symbol", "Symbol", false],
  ["description_en", "Description EN", false],
  ["description_id", "Description ID", false],
  ["image_url", "Image URL (kosong = file lokal; none = tanpa gambar)", false],
  ["sort_order", "Sort order", false],
  ["active", "Active (true/false)", false],
] as const;

function emptyRow(): Row {
  return { slug: "", nama: "", active: "true", sort_order: "999" };
}

export function CharactersEditor({
  rows,
  images,
}: {
  rows: Row[];
  images: Record<string, ImageMeta>;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(rows[0]?.slug ?? null);
  const [draft, setDraft] = useState<Row>(() => ({ ...(rows[0] ?? emptyRow()) }));
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const imageMeta = useMemo(() => {
    if (!draft.slug) return null;
    return images[draft.slug] ?? null;
  }, [draft.slug, images]);

  function pick(slug: string | null, row?: Row) {
    setSelected(slug);
    setDraft({ ...(row ?? emptyRow()) });
    setMessage(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.slug?.trim() || !draft.nama?.trim()) {
      setMessage("Slug dan nama wajib.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/admin/characters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Gagal menyimpan.");
      return;
    }
    setMessage("Tersimpan ke tab characters.");
    setSelected(draft.slug);
    router.refresh();
  }

  async function remove() {
    if (!draft.slug || !confirm(`Hapus wayang "${draft.slug}"?`)) return;
    setBusy(true);
    await fetch(`/api/admin/characters?slug=${encodeURIComponent(draft.slug)}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
    pick(null, emptyRow());
  }

  async function uploadImage(file: File) {
    if (!draft.slug?.trim()) {
      setMessage("Isi slug dulu sebelum upload.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const form = new FormData();
    form.set("slug", draft.slug);
    form.set("file", file);
    const res = await fetch("/api/admin/characters/image", { method: "POST", body: form });
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; image_url?: string; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Upload gagal.");
      return;
    }
    setDraft((p) => ({ ...p, image_url: data.image_url ?? "" }));
    setMessage("Gambar di-upload & mengganti yang lama.");
    router.refresh();
  }

  async function excludeImage() {
    if (!draft.slug || !confirm("Sembunyikan foto di website (placeholder saja)?")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/characters/image?slug=${encodeURIComponent(draft.slug)}`, {
      method: "DELETE",
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Gagal mengecualikan gambar.");
      return;
    }
    setDraft((p) => ({ ...p, image_url: "none" }));
    setMessage("Gambar dikecualikan di website.");
    router.refresh();
  }

  function downloadImage() {
    if (!draft.slug) return;
    window.open(`/api/admin/characters/image?slug=${encodeURIComponent(draft.slug)}`, "_blank");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="rounded-lg border border-stone-200/90 bg-white p-3 shadow-sm">
        <button
          type="button"
          className="mb-2 w-full rounded-md border border-dashed border-stone-300 py-2 text-xs font-medium hover:bg-stone-50"
          onClick={() => pick(null, emptyRow())}
        >
          + Karakter baru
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
                {r.nama || r.slug}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <form onSubmit={save} className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <div className="rounded-lg border border-stone-100 bg-stone-50/80 p-4">
          <p className="text-xs font-medium text-charcoal/70">Foto wayang</p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="relative h-40 w-32 shrink-0 overflow-hidden rounded-md border border-stone-200 bg-stone-200">
              {imageMeta?.previewUrl && !imageMeta.excluded ? (
                <Image
                  src={imageMeta.previewUrl}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="128px"
                  unoptimized={imageMeta.previewUrl.startsWith("http")}
                />
              ) : (
                <span className="flex h-full items-center justify-center px-2 text-center text-[10px] text-charcoal/45">
                  {imageMeta?.excluded ? "Excluded" : "No image"}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-wrap gap-2 text-sm">
              <label className="cursor-pointer rounded-md bg-charcoal px-3 py-2 text-white hover:bg-charcoal/90">
                Replace / upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadImage(f);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                disabled={
                  busy ||
                  !draft.slug ||
                  !imageMeta?.previewUrl ||
                  imageMeta.excluded ||
                  imageMeta.source === "missing"
                }
                onClick={downloadImage}
                className="rounded-md border border-stone-300 px-3 py-2 disabled:opacity-40"
              >
                Download
              </button>
              <button
                type="button"
                disabled={busy || !draft.slug}
                onClick={excludeImage}
                className="rounded-md border border-red-200 px-3 py-2 text-red-800 hover:bg-red-50 disabled:opacity-40"
              >
                Exclude image
              </button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-charcoal/45">
            Upload menyimpan ke <code className="font-mono">public/wayang/</code> dan mengganti file lama. Exclude =
            kolom <code className="font-mono">image_url</code> = <code className="font-mono">none</code>.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([key, label, req]) => (
            <label
              key={key}
              className={`block text-sm ${key.startsWith("description") || key === "image_url" ? "sm:col-span-2" : ""}`}
            >
              <span className="text-xs text-charcoal/55">
                {label}
                {req ? " *" : ""}
              </span>
              {key.startsWith("description") ? (
                <textarea
                  className="input-admin mt-1 w-full"
                  rows={4}
                  value={draft[key] ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                  required={req}
                />
              ) : (
                <input
                  className="input-admin mt-1 w-full"
                  value={draft[key] ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                  required={req}
                />
              )}
            </label>
          ))}
        </div>
        {message ? <p className="text-sm text-gold">{message}</p> : null}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
          >
            Simpan
          </button>
          {rows.some((r) => r.slug === draft.slug) ? (
            <button type="button" onClick={remove} className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-800">
              Hapus karakter
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}