"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminToggle } from "@/components/admin/AdminToggle";
import { PackageHeroCropModal } from "@/components/admin/PackageHeroCropModal";
import { ensureUniquePackageSlug, slugifyPackageTitle } from "@/lib/admin/package-slug";
import type { InspirationAdminPost, InspirationAdminTag } from "@/lib/inspiration/types";

const inputClass =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-gold";

function blankPost(categorySlug: string): InspirationAdminPost {
  return {
    slug: "",
    title: "",
    excerpt: "",
    body: "",
    categorySlug,
    author: "",
    dateLabel: "",
    imageUrl: "",
    featured: false,
    popular: false,
    sortOrder: 0,
    active: true,
  };
}

async function postJson(body: unknown): Promise<{ ok: boolean; error?: string; post?: InspirationAdminPost; tags?: InspirationAdminTag[] }> {
  const res = await fetch("/api/admin/inspiration", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok?: boolean; error?: string; post?: InspirationAdminPost; tags?: InspirationAdminTag[] };
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || "Gagal menyimpan.");
  }
  return { ok: true, post: data.post, tags: data.tags };
}

export function InspirationEditor({
  posts: initialPosts,
  tags: initialTags,
}: {
  posts: InspirationAdminPost[];
  tags: InspirationAdminTag[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [posts, setPosts] = useState(initialPosts);
  const [tags, setTags] = useState(initialTags);
  const [draft, setDraft] = useState<InspirationAdminPost | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);

  function note(text: string | null, problem: string | null = null) {
    setMessage(text);
    setError(problem);
  }

  function tagLabel(slug: string): string {
    const tag = tags.find((item) => item.slug === slug);
    return tag ? tag.label : slug;
  }

  async function saveTags(next: InspirationAdminTag[], success: string) {
    setBusy(true);
    note(null);
    try {
      const saved = await postJson({ action: "save-tags", tags: next });
      setTags(saved.tags ?? next);
      note(success);
      router.refresh();
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan tab.");
    } finally {
      setBusy(false);
    }
  }

  function moveTag(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= tags.length) return;
    const next = [...tags];
    const [row] = next.splice(index, 1);
    next.splice(target, 0, row);
    const ordered = next.map((tag, order) => ({ ...tag, sortOrder: order }));
    setTags(ordered);
    void saveTags(ordered, "Urutan tab tersimpan.");
  }

  async function movePost(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= posts.length) return;
    const next = [...posts];
    const [row] = next.splice(index, 1);
    next.splice(target, 0, row);
    setPosts(next);
    setBusy(true);
    note(null);
    try {
      await postJson({ action: "reorder-posts", slugs: next.map((post) => post.slug) });
      note("Urutan artikel tersimpan.");
      router.refresh();
    } catch (err) {
      setPosts(posts);
      note(null, err instanceof Error ? err.message : "Gagal mengubah urutan.");
    } finally {
      setBusy(false);
    }
  }

  function openNew() {
    setDraft(blankPost(tags[0]?.slug ?? "culture"));
    setIsNew(true);
    note(null);
  }

  function openEdit(post: InspirationAdminPost) {
    setDraft({ ...post });
    setIsNew(false);
    note(null);
  }

  async function persistDraft(current: InspirationAdminPost): Promise<InspirationAdminPost | null> {
    const slug = current.slug || ensureUniquePackageSlug(
      slugifyPackageTitle(current.title || "artikel"),
      posts.map((post) => post.slug),
    );
    const saved = await postJson({ action: "save-post", post: { ...current, slug } });
    if (!saved.post) throw new Error("Artikel tersimpan, tapi balasan server kosong.");
    setPosts((list) => {
      const without = list.filter((post) => post.slug !== saved.post!.slug);
      return [...without, saved.post!].sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setDraft(saved.post);
    setIsNew(false);
    return saved.post;
  }

  async function saveDraft() {
    if (!draft) return;
    setBusy(true);
    note(null);
    try {
      await persistDraft(draft);
      note("Artikel tersimpan. Halaman Inspiration sudah ikut berubah.");
      router.refresh();
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menyimpan artikel.");
    } finally {
      setBusy(false);
    }
  }

  async function removePost(post: InspirationAdminPost) {
    if (!window.confirm(`Hapus artikel “${post.title}”? Artikel ini hilang dari situs.`)) return;
    setBusy(true);
    note(null);
    try {
      await postJson({ action: "delete-post", slug: post.slug });
      setPosts((list) => list.filter((item) => item.slug !== post.slug));
      if (draft?.slug === post.slug) setDraft(null);
      note("Artikel dihapus.");
      router.refresh();
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menghapus artikel.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadCropped(file: File) {
    if (!draft) return;
    setBusy(true);
    note(null);
    try {
      const saved = draft.slug ? draft : await persistDraft(draft);
      if (!saved) throw new Error("Simpan artikel dulu.");
      const form = new FormData();
      form.set("slug", saved.slug);
      form.set("file", file);
      const res = await fetch("/api/admin/inspiration/image", { method: "POST", body: form });
      const data = (await res.json()) as { ok?: boolean; error?: string; imageUrl?: string };
      if (!res.ok || data.ok === false || !data.imageUrl) {
        throw new Error(data.error || "Gagal mengunggah gambar.");
      }
      const next = { ...saved, imageUrl: data.imageUrl };
      setDraft(next);
      setPosts((list) => list.map((post) => (post.slug === next.slug ? next : post)));
      setCropFile(null);
      note("Gambar tersimpan.");
      router.refresh();
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setBusy(false);
    }
  }

  async function removeImage() {
    if (!draft?.slug || !draft.imageUrl) return;
    if (!window.confirm("Hapus gambar dari artikel ini?")) return;
    setBusy(true);
    note(null);
    try {
      const res = await fetch(`/api/admin/inspiration/image?slug=${encodeURIComponent(draft.slug)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || data.ok === false) throw new Error(data.error || "Gagal menghapus gambar.");
      const next = { ...draft, imageUrl: "" };
      setDraft(next);
      setPosts((list) => list.map((post) => (post.slug === next.slug ? next : post)));
      note("Gambar dihapus dari artikel.");
      router.refresh();
    } catch (err) {
      note(null, err instanceof Error ? err.message : "Gagal menghapus gambar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-sans text-base font-semibold text-charcoal">Urutan tab</h2>
        <p className="mt-1 max-w-2xl font-sans text-sm leading-relaxed text-charcoal/65">
          Pengunjung memfilter artikel dengan tab ini. <strong>All</strong> selalu di kiri dan tidak bisa dipindah.
          Naikkan atau turunkan tab lain. Nama tab bisa diubah, lalu tekan simpan.
        </p>
        <ol className="mt-4 space-y-2">
          <li className="flex items-center gap-3 rounded-md border border-dashed border-stone-200 bg-stone-50 px-3 py-2">
            <span className="w-6 font-sans text-xs text-charcoal/40">1</span>
            <span className="font-sans text-sm text-charcoal">All</span>
          </li>
          {tags.map((tag, index) => (
            <li key={tag.slug} className="grid gap-2 rounded-md border border-stone-200 px-3 py-2 sm:grid-cols-[auto_1fr_auto] sm:items-center">
              <span className="font-sans text-xs text-charcoal/40">{index + 2}</span>
              <input
                className={inputClass}
                aria-label={`Nama tab ${index + 2}`}
                value={tag.label}
                disabled={busy}
                onChange={(event) => {
                  const label = event.target.value;
                  setTags((list) => list.map((item) => (item.slug === tag.slug ? { ...item, label } : item)));
                }}
              />
              <div className="flex gap-1">
                <button type="button" className="rounded-md border border-stone-300 px-2 py-1 font-sans text-xs" disabled={busy || index === 0} onClick={() => moveTag(index, -1)}>
                  Naik
                </button>
                <button type="button" className="rounded-md border border-stone-300 px-2 py-1 font-sans text-xs" disabled={busy || index === tags.length - 1} onClick={() => moveTag(index, 1)}>
                  Turun
                </button>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={busy}
          onClick={() => void saveTags(tags, "Nama tab tersimpan.")}
          className="mt-3 rounded-md bg-charcoal px-4 py-2 font-sans text-sm font-medium text-parchment disabled:opacity-50"
        >
          Simpan nama tab
        </button>
      </section>

      {message ? <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 font-sans text-sm text-emerald-800">{message}</p> : null}
      {error ? <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-sans text-sm text-red-800">{error}</p> : null}

      {draft ? (
        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold text-charcoal">{isNew ? "Artikel baru" : "Edit artikel"}</h2>
            <button type="button" className="font-sans text-sm text-charcoal/60 underline" onClick={() => setDraft(null)}>
              Kembali ke daftar
            </button>
          </div>
          <p className="mt-1 font-sans text-sm text-charcoal/60">
            Tulis sekali. Bahasa lain mengikuti terjemahan situs.
          </p>

          <div className="mt-5 grid max-w-2xl gap-4">
            <Field label="Judul">
              <input className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </Field>
            <Field label="Ringkasan" hint="Kalimat pendek di kartu artikel.">
              <textarea className={`${inputClass} min-h-24`} value={draft.excerpt} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} />
            </Field>
            <Field label="Deskripsi" hint="Isi lengkap di halaman artikel. Tekan Enter untuk baris baru.">
              <textarea className={`${inputClass} min-h-40`} value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
            </Field>
            <Field label="Masuk tab" hint="Artikel ini muncul saat pengunjung memilih tab tersebut.">
              <select
                className={inputClass}
                value={draft.categorySlug}
                onChange={(event) => setDraft({ ...draft, categorySlug: event.target.value })}
              >
                {tags.map((tag) => (
                  <option key={tag.slug} value={tag.slug}>
                    {tag.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Penulis">
              <input className={inputClass} value={draft.author} onChange={(event) => setDraft({ ...draft, author: event.target.value })} />
            </Field>
            <Field label="Tanggal tampil" hint="Teks bebas, misalnya “1 week ago”.">
              <input className={inputClass} value={draft.dateLabel} onChange={(event) => setDraft({ ...draft, dateLabel: event.target.value })} />
            </Field>
            <Field label="Tampilkan di situs" hint="Matikan kalau artikel belum siap dilihat pengunjung.">
              <AdminToggle
                checked={draft.active}
                onChange={(active) => setDraft({ ...draft, active })}
                label={draft.active ? "Tayang" : "Disembunyikan"}
              />
            </Field>
          </div>

          <div className="mt-4 space-y-3">
            <AdminToggle
              checked={draft.popular}
              onChange={(popular) => setDraft({ ...draft, popular })}
              label="Masukkan ke Bacaan populer"
              description="Artikel ini muncul di kolom kanan halaman Inspiration."
            />
            <AdminToggle
              checked={draft.featured}
              onChange={(featured) => setDraft({ ...draft, featured })}
              label="Tampilkan di gambar besar"
              description="Gambar geser di bagian atas halaman Inspiration."
            />
          </div>

          <div className="mt-5 rounded-md border border-stone-200 p-3">
            <p className="font-sans text-sm font-medium text-charcoal">Gambar</p>
            <p className="mt-1 font-sans text-[11px] leading-snug text-charcoal/55">
              Unggah, geser, dan potong. Pilih “Lebar (16:9)” supaya pas di kartu artikel.
            </p>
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
                disabled={busy || !draft.imageUrl || !draft.slug}
                onClick={() => void removeImage()}
                className="rounded-md border border-red-200 px-3 py-2 font-sans text-sm text-red-700 disabled:opacity-40"
              >
                Hapus gambar
              </button>
              {draft.slug && draft.imageUrl ? (
                <a
                  href={`/api/admin/inspiration/image?slug=${encodeURIComponent(draft.slug)}`}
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
                if (file) setCropFile(file);
              }}
            />
          </div>

          {draft.slug ? (
            <p className="mt-3 font-sans text-xs text-charcoal/50">Alamat halaman: /inspiration/{draft.slug}</p>
          ) : (
            <p className="mt-3 font-sans text-xs text-charcoal/50">Alamat halaman dibuat otomatis dari judul saat disimpan.</p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void saveDraft()} className="rounded-md bg-charcoal px-4 py-2 font-sans text-sm font-medium text-parchment disabled:opacity-50">
              {busy ? "Menyimpan…" : "Simpan artikel"}
            </button>
            {!isNew && draft.slug ? (
              <button type="button" disabled={busy} onClick={() => void removePost(draft)} className="rounded-md border border-red-200 px-4 py-2 font-sans text-sm text-red-700 disabled:opacity-40">
                Hapus artikel
              </button>
            ) : null}
          </div>
        </section>
      ) : (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-base font-semibold text-charcoal">Artikel</h2>
              <p className="mt-1 font-sans text-sm text-charcoal/60">Urutan di sini sama dengan urutan di halaman Inspiration.</p>
            </div>
            <button type="button" onClick={openNew} className="rounded-md bg-charcoal px-4 py-2 font-sans text-sm font-medium text-parchment">
              Tambah artikel
            </button>
          </div>
          {posts.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-300 px-4 py-10 text-center font-sans text-sm text-charcoal/60">
              Belum ada artikel.
            </p>
          ) : (
            <ul className="space-y-3">
              {posts.map((post, index) => (
                <li key={post.slug} className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
                  <div className="h-16 w-full overflow-hidden rounded-md bg-stone-100 sm:w-28">
                    {post.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-sm font-semibold text-charcoal">{post.title}</p>
                    <p className="mt-1 font-sans text-xs text-charcoal/55">{tagLabel(post.categorySlug)}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {post.popular ? <Badge>Bacaan populer</Badge> : null}
                      {post.featured ? <Badge>Gambar besar</Badge> : null}
                      {!post.active ? <Badge>Disembunyikan</Badge> : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button type="button" className="rounded-md border border-stone-300 px-2 py-1 font-sans text-xs" disabled={busy || index === 0} onClick={() => void movePost(index, -1)}>
                      Naik
                    </button>
                    <button type="button" className="rounded-md border border-stone-300 px-2 py-1 font-sans text-xs" disabled={busy || index === posts.length - 1} onClick={() => void movePost(index, 1)}>
                      Turun
                    </button>
                    <button type="button" className="rounded-md border border-stone-300 px-2 py-1 font-sans text-xs" onClick={() => openEdit(post)}>
                      Edit
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <PackageHeroCropModal
        open={cropFile != null}
        source={cropFile}
        busy={busy}
        initialPresetId="wide"
        onClose={() => {
          if (!busy) setCropFile(null);
        }}
        onConfirm={(file) => void uploadCropped(file)}
      />
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="font-sans text-sm font-medium text-charcoal">{label}</span>
      {hint ? <span className="mt-0.5 block font-sans text-[11px] leading-snug text-charcoal/55">{hint}</span> : null}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-stone-100 px-2 py-0.5 font-sans text-[10px] text-charcoal/70">{children}</span>;
}
