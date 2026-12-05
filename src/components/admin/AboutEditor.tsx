"use client";

import { useRef, useState } from "react";
import { PackageHeroCropModal } from "@/components/admin/PackageHeroCropModal";
import type { AboutPhoto, AboutPoint, AboutStore, AboutTag } from "@/lib/about/content-types";

type Draft = AboutPhoto & { newTagLabel: string };

async function postJson(body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch("/api/admin/about", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.ok === false) {
    throw new Error(typeof data.error === "string" ? data.error : "Gagal menyimpan.");
  }
  return data;
}

function asPhotos(value: unknown): AboutPhoto[] | null {
  return Array.isArray(value) ? (value as AboutPhoto[]) : null;
}

function asTags(value: unknown): AboutTag[] | null {
  return Array.isArray(value) ? (value as AboutTag[]) : null;
}

export function AboutEditor({ store }: { store: AboutStore }) {
  const [points, setPoints] = useState<AboutPoint[]>(store.points);
  const [galleryTitle, setGalleryTitle] = useState(store.galleryTitle);
  const [galleryIntro, setGalleryIntro] = useState(store.galleryIntro);
  const [tags, setTags] = useState<AboutTag[]>(store.tags);
  const [photos, setPhotos] = useState<AboutPhoto[]>(store.photos);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<File | string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function note(ok: string | null, err?: string) {
    setMessage(ok);
    setError(err ?? null);
  }

  async function savePoints() {
    setBusy(true);
    note(null);
    try {
      const data = await postJson({ action: "save-points", points });
      const saved = Array.isArray(data.points) ? (data.points as AboutPoint[]) : points;
      setPoints(saved);
      note("Tiga poin tersimpan. Halaman About sudah ikut berubah.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan poin.");
    } finally {
      setBusy(false);
    }
  }

  async function saveGalleryCopy() {
    setBusy(true);
    note(null);
    try {
      const data = await postJson({ action: "save-gallery-copy", galleryTitle, galleryIntro });
      if (typeof data.galleryTitle === "string") setGalleryTitle(data.galleryTitle);
      if (typeof data.galleryIntro === "string") setGalleryIntro(data.galleryIntro);
      note("Teks galeri tersimpan.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan teks galeri.");
    } finally {
      setBusy(false);
    }
  }

  async function saveTags() {
    setBusy(true);
    note(null);
    try {
      const data = await postJson({ action: "save-tags", tags });
      const saved = asTags(data.tags);
      const list = asPhotos(data.photos);
      if (saved) setTags(saved);
      if (list) setPhotos(list);
      if (saved && draft && !saved.some((tag) => tag.slug === draft.tagSlug)) {
        setDraft({ ...draft, tagSlug: saved[0]?.slug ?? "", newTagLabel: "" });
      }
      note("Tag tersimpan.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan tag.");
    } finally {
      setBusy(false);
    }
  }

  function openPhoto(photo: AboutPhoto) {
    setDraft({ ...photo, newTagLabel: "" });
    note(null);
  }

  async function addPhoto() {
    setBusy(true);
    note(null);
    try {
      const data = await postJson({
        action: "save-photo",
        photo: {
          id: "",
          imageUrl: "",
          caption: "",
          tagSlug: tags[0]?.slug ?? "",
          span: 1,
        },
      });
      const saved = data.photo as AboutPhoto;
      const list = asPhotos(data.photos);
      if (list) setPhotos(list);
      setDraft({ ...saved, newTagLabel: "" });
      note("Foto baru ditambahkan. Unggah gambarnya, isi keterangan, lalu simpan.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menambah foto.");
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    if (!draft) return;
    setBusy(true);
    note(null);
    try {
      const data = await postJson({
        action: "save-photo",
        photo: draft,
        newTagLabel: draft.newTagLabel,
      });
      const saved = data.photo as AboutPhoto;
      const list = asPhotos(data.photos);
      const nextTags = asTags(data.tags);
      if (list) setPhotos(list);
      if (nextTags) setTags(nextTags);
      setDraft({ ...saved, newTagLabel: "" });
      note("Foto tersimpan.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan foto.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(photo: AboutPhoto) {
    if (!window.confirm("Hapus foto ini dari galeri About?")) return;
    setBusy(true);
    note(null);
    try {
      const data = await postJson({ action: "delete-photo", id: photo.id });
      const list = asPhotos(data.photos);
      if (list) setPhotos(list);
      if (draft?.id === photo.id) setDraft(null);
      note("Foto dihapus.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menghapus foto.");
    } finally {
      setBusy(false);
    }
  }

  async function movePhoto(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= photos.length) return;
    const copy = [...photos];
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item as AboutPhoto);
    setPhotos(copy);
    setBusy(true);
    note(null);
    try {
      const data = await postJson({ action: "reorder-photos", ids: copy.map((photo) => photo.id) });
      const list = asPhotos(data.photos);
      if (list) setPhotos(list);
    } catch (err) {
      setPhotos(photos);
      note(null, err instanceof Error ? err.message : "Gagal mengubah urutan.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadCropped(file: File) {
    if (!draft?.id) {
      note(null, "Simpan foto dulu, baru unggah gambar.");
      return;
    }
    setBusy(true);
    note(null);
    try {
      const form = new FormData();
      form.set("id", draft.id);
      form.set("file", file);
      const res = await fetch("/api/admin/about/image", { method: "POST", body: form });
      const data = (await res.json()) as { ok?: boolean; error?: string; photo?: AboutPhoto };
      if (!res.ok || data.ok === false || !data.photo) throw new Error(data.error || "Gagal mengunggah gambar.");
      const saved = { ...draft, ...data.photo, newTagLabel: draft.newTagLabel };
      setDraft(saved);
      setPhotos((list) => list.map((photo) => (photo.id === saved.id ? data.photo! : photo)));
      setCropSource(null);
      note("Gambar tersimpan.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setBusy(false);
    }
  }

  async function removeImage() {
    if (!draft?.id || !draft.imageUrl) return;
    if (!window.confirm("Hapus gambar dari foto ini?")) return;
    setBusy(true);
    note(null);
    try {
      const res = await fetch(`/api/admin/about/image?id=${encodeURIComponent(draft.id)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string; photo?: AboutPhoto };
      if (!res.ok || data.ok === false || !data.photo) throw new Error(data.error || "Gagal menghapus gambar.");
      const saved = { ...draft, imageUrl: "", newTagLabel: draft.newTagLabel };
      setDraft(saved);
      setPhotos((list) => list.map((photo) => (photo.id === saved.id ? { ...photo, imageUrl: "" } : photo)));
      note("Gambar dihapus.");
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menghapus gambar.");
    } finally {
      setBusy(false);
    }
  }

  function moveTag(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= tags.length) return;
    const copy = [...tags];
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item as AboutTag);
    setTags(copy.map((tag, order) => ({ ...tag, sortOrder: order })));
  }

  const tagLabel = (slug: string) => tags.find((tag) => tag.slug === slug)?.label || "Tanpa tag";

  return (
    <div className="space-y-8">
      {message ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 font-sans text-sm text-emerald-800">{message}</p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-800">{error}</p>
      ) : null}

      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <h2 className="font-sans text-sm font-semibold text-charcoal">Tiga poin bisnis</h2>
        <p className="mt-1 font-sans text-[11px] leading-relaxed text-charcoal/55">
          Tulis sekali. Bahasa lain mengikuti terjemahan situs. Ini tiga blok di atas galeri pada halaman About.
        </p>
        <div className="mt-4 space-y-4">
          {points.map((point, index) => (
            <div key={index} className="rounded-lg border border-stone-200 bg-parchment/40 p-3">
              <p className="font-sans text-[10px] font-bold tracking-wide text-gold uppercase">Poin {index + 1}</p>
              <label className="mt-2 block font-sans text-xs text-charcoal/60">
                Judul
                <input
                  className="input-admin mt-1 w-full"
                  value={point.title}
                  onChange={(event) =>
                    setPoints((list) => list.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)))
                  }
                />
              </label>
              <label className="mt-2 block font-sans text-xs text-charcoal/60">
                Penjelasan
                <textarea
                  className="input-admin mt-1 w-full resize-y"
                  rows={3}
                  value={point.body}
                  onChange={(event) =>
                    setPoints((list) => list.map((item, i) => (i === index ? { ...item, body: event.target.value } : item)))
                  }
                />
              </label>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void savePoints()}
          className="mt-4 rounded-md bg-charcoal px-4 py-2 font-sans text-sm text-parchment disabled:opacity-50"
        >
          Simpan poin
        </button>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <h2 className="font-sans text-sm font-semibold text-charcoal">Inside the workshop & collection</h2>
        <p className="mt-1 font-sans text-[11px] leading-relaxed text-charcoal/55">
          Judul dan pengantar galeri. Tag dan foto diatur di bawah.
        </p>
        <label className="mt-3 block font-sans text-xs text-charcoal/60">
          Judul
          <input className="input-admin mt-1 w-full" value={galleryTitle} onChange={(event) => setGalleryTitle(event.target.value)} />
        </label>
        <label className="mt-3 block font-sans text-xs text-charcoal/60">
          Pengantar
          <textarea
            className="input-admin mt-1 w-full resize-y"
            rows={3}
            value={galleryIntro}
            onChange={(event) => setGalleryIntro(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={() => void saveGalleryCopy()}
          className="mt-4 rounded-md bg-charcoal px-4 py-2 font-sans text-sm text-parchment disabled:opacity-50"
        >
          Simpan teks galeri
        </button>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <h2 className="font-sans text-sm font-semibold text-charcoal">Tag galeri</h2>
        <p className="mt-1 font-sans text-[11px] leading-relaxed text-charcoal/55">
          Tab filter di galeri. “All” selalu ada di depan dan tidak perlu dibuat. Tag baru bisa dipakai di foto.
        </p>
        <div className="mt-4 space-y-2">
          {tags.map((tag, index) => (
            <div key={`${tag.slug}-${index}`} className="flex flex-wrap items-center gap-2">
              <input
                className="input-admin min-w-0 flex-1"
                value={tag.label}
                aria-label={`Nama tag ${index + 1}`}
                onChange={(event) =>
                  setTags((list) => list.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)))
                }
              />
              <button type="button" disabled={index === 0 || busy} onClick={() => moveTag(index, -1)} className="text-xs font-semibold text-charcoal/50 disabled:opacity-30">
                Naik
              </button>
              <button
                type="button"
                disabled={index === tags.length - 1 || busy}
                onClick={() => moveTag(index, 1)}
                className="text-xs font-semibold text-charcoal/50 disabled:opacity-30"
              >
                Turun
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setTags((list) => list.filter((_, i) => i !== index))}
                className="text-xs font-semibold text-charcoal/45 hover:text-red-700"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setTags((list) => [...list, { slug: "", label: "", sortOrder: list.length }])}
            className="rounded-md border border-dashed border-stone-300 px-3 py-1.5 font-sans text-xs font-semibold text-charcoal/70"
          >
            + Tambah tag
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveTags()}
            className="rounded-md bg-charcoal px-3 py-1.5 font-sans text-xs text-parchment disabled:opacity-50"
          >
            Simpan tag
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-sans text-sm font-semibold text-charcoal">Foto galeri</h2>
          <button
            type="button"
            disabled={busy}
            onClick={() => void addPhoto()}
            className="rounded-md border border-dashed border-stone-300 px-3 py-1.5 font-sans text-xs font-semibold text-charcoal/70"
          >
            + Tambah foto
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {photos.map((photo, index) => (
            <li key={photo.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 p-2">
              <div className="relative h-14 w-20 overflow-hidden rounded bg-stone-100">
                {photo.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center px-1 text-center font-sans text-[10px] text-charcoal/40">
                    Belum ada
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-sm text-charcoal">{photo.caption.trim() || "Tanpa keterangan"}</p>
                <p className="font-sans text-[11px] text-charcoal/50">{tagLabel(photo.tagSlug)}</p>
              </div>
              <button type="button" disabled={index === 0 || busy} onClick={() => void movePhoto(index, -1)} className="text-xs font-semibold text-charcoal/50 disabled:opacity-30">
                Naik
              </button>
              <button
                type="button"
                disabled={index === photos.length - 1 || busy}
                onClick={() => void movePhoto(index, 1)}
                className="text-xs font-semibold text-charcoal/50 disabled:opacity-30"
              >
                Turun
              </button>
              <button type="button" disabled={busy} onClick={() => openPhoto(photo)} className="text-xs font-semibold text-charcoal">
                Edit
              </button>
              <button type="button" disabled={busy} onClick={() => void removePhoto(photo)} className="text-xs font-semibold text-charcoal/45 hover:text-red-700">
                Hapus
              </button>
            </li>
          ))}
        </ul>

        {draft ? (
          <div className="mt-5 rounded-lg border border-gold/30 bg-parchment/30 p-4">
            <p className="font-sans text-sm font-medium text-charcoal">Edit foto</p>
            <div className="mt-3 overflow-hidden rounded-md bg-stone-100">
              {draft.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.imageUrl} alt="" className="aspect-[16/9] w-full object-cover" />
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center font-sans text-sm text-charcoal/45">Belum ada gambar</div>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="rounded-md bg-charcoal px-3 py-2 font-sans text-sm text-parchment disabled:opacity-50"
              >
                Unggah & potong
              </button>
              <button
                type="button"
                disabled={busy || !draft.imageUrl}
                onClick={() => setCropSource(draft.imageUrl)}
                className="rounded-md border border-stone-300 px-3 py-2 font-sans text-sm text-charcoal disabled:opacity-40"
              >
                Ubah crop
              </button>
              <button
                type="button"
                disabled={busy || !draft.imageUrl}
                onClick={() => void removeImage()}
                className="rounded-md border border-red-200 px-3 py-2 font-sans text-sm text-red-700 disabled:opacity-40"
              >
                Hapus gambar
              </button>
              {draft.imageUrl ? (
                <a
                  href={`/api/admin/about/image?id=${encodeURIComponent(draft.id)}`}
                  className="rounded-md border border-stone-300 px-3 py-2 font-sans text-sm text-charcoal"
                >
                  Unduh gambar
                </a>
              ) : (
                <span className="rounded-md border border-stone-200 px-3 py-2 font-sans text-sm text-charcoal/35">Unduh gambar</span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) setCropSource(file);
              }}
            />
            <label className="mt-4 block font-sans text-xs text-charcoal/60">
              Keterangan
              <input
                className="input-admin mt-1 w-full"
                value={draft.caption}
                onChange={(event) => setDraft({ ...draft, caption: event.target.value })}
              />
            </label>
            <label className="mt-3 block font-sans text-xs text-charcoal/60">
              Pakai tag yang sudah ada
              <select
                className="input-admin mt-1 w-full"
                value={draft.tagSlug}
                onChange={(event) => setDraft({ ...draft, tagSlug: event.target.value, newTagLabel: "" })}
              >
                {tags.filter((tag) => tag.slug).map((tag) => (
                  <option key={tag.slug} value={tag.slug}>
                    {tag.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block font-sans text-xs text-charcoal/60">
              Atau buat tag baru
              <input
                className="input-admin mt-1 w-full"
                value={draft.newTagLabel}
                placeholder="Kosongkan kalau memakai tag di atas"
                onChange={(event) => setDraft({ ...draft, newTagLabel: event.target.value })}
              />
            </label>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveDraft()}
                className="rounded-md bg-charcoal px-4 py-2 font-sans text-sm text-parchment disabled:opacity-50"
              >
                Simpan foto
              </button>
              <button type="button" disabled={busy} onClick={() => setDraft(null)} className="rounded-md border border-stone-300 px-4 py-2 font-sans text-sm text-charcoal">
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <PackageHeroCropModal
        open={cropSource !== null}
        source={cropSource}
        busy={busy}
        initialPresetId="wide"
        onClose={() => setCropSource(null)}
        onConfirm={(file) => void uploadCropped(file)}
      />
    </div>
  );
}
