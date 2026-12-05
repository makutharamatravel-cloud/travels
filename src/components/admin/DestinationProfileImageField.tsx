"use client";

import { useRef, useState } from "react";
import { PackageHeroCropModal } from "@/components/admin/PackageHeroCropModal";

const SLOT_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

function slotFromImage(citySlug: string, image: string): string | null {
  const slug = citySlug.trim().toLowerCase();
  const prefix = `/destinations/${slug}--`;
  if (!slug || !image.startsWith(prefix)) return null;
  const name = image.slice(prefix.length).replace(/\.(jpe?g|png|webp)$/i, "");
  return SLOT_RE.test(name) ? name : null;
}

type Props = {
  citySlug: string;
  /** Stable filename slot. Generated on first upload when omitted. */
  imageSlot?: string;
  slotPrefix: string;
  image: string;
  /** Shown when this item has no photo of its own. Cropping it saves a new photo for this item. */
  fallbackImage?: string;
  fallbackHint?: string;
  busy?: boolean;
  preset?: "wide" | "card";
  onChange: (image: string, imageSlot: string) => void;
  onError: (message: string) => void;
};

export function DestinationProfileImageField({
  citySlug,
  imageSlot,
  slotPrefix,
  image,
  fallbackImage,
  fallbackHint,
  busy,
  preset = "wide",
  onChange,
  onError,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [source, setSource] = useState<File | string | null>(null);
  const [pendingSlot, setPendingSlot] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const ownsFile = Boolean(image.trim());
  const shown = image.trim() || fallbackImage?.trim() || "";
  const locked = Boolean(busy) || uploading;
  const canUpload = Boolean(citySlug.trim()) && !locked;

  function resolveSlot(): string {
    if (imageSlot && SLOT_RE.test(imageSlot)) return imageSlot;
    return slotFromImage(citySlug, image) ?? `${slotPrefix}-${Date.now().toString(36)}`;
  }

  function openCrop(next: File | string) {
    setPendingSlot(resolveSlot());
    setSource(next);
    setCropOpen(true);
  }

  async function upload(file: File) {
    const slot = pendingSlot ?? resolveSlot();
    if (!citySlug.trim()) {
      onError("Isi slug destinasi dulu, lalu unggah foto.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.set("slug", citySlug.trim());
      form.set("slot", slot);
      form.set("file", file);
      const res = await fetch("/api/admin/destinations/profile-image", { method: "POST", body: form });
      const data = (await res.json()) as { image_url?: string; error?: string };
      if (!res.ok || !data.image_url) {
        onError(data.error ?? "Upload gagal.");
        return;
      }
      onChange(data.image_url, slot);
      setCropOpen(false);
    } catch {
      onError("Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  }

  async function remove() {
    if (!ownsFile) return;
    if (!window.confirm("Hapus gambar dari item ini?")) return;
    const slot = (imageSlot && SLOT_RE.test(imageSlot) ? imageSlot : null) ?? slotFromImage(citySlug, image);
    setUploading(true);
    try {
      if (slot) {
        const res = await fetch(
          `/api/admin/destinations/profile-image?slug=${encodeURIComponent(citySlug.trim())}&slot=${encodeURIComponent(slot)}`,
          { method: "DELETE" },
        );
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          onError(data.error ?? "Gagal menghapus foto.");
          return;
        }
      }
      onChange("", imageSlot ?? slot ?? "");
    } catch {
      onError("Gagal menghapus foto.");
    } finally {
      setUploading(false);
    }
  }

  const downloadHref =
    ownsFile && imageSlot && SLOT_RE.test(imageSlot)
      ? `/api/admin/destinations/profile-image?slug=${encodeURIComponent(citySlug.trim())}&slot=${encodeURIComponent(imageSlot)}`
      : ownsFile && slotFromImage(citySlug, image)
        ? `/api/admin/destinations/profile-image?slug=${encodeURIComponent(citySlug.trim())}&slot=${encodeURIComponent(slotFromImage(citySlug, image)!)}`
        : ownsFile
          ? image
          : "";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative h-20 w-32 overflow-hidden rounded-md border border-stone-200 bg-stone-100">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center px-2 text-center text-[10px] text-charcoal/40">
              Belum ada foto
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <button
            type="button"
            disabled={!canUpload}
            onClick={() => inputRef.current?.click()}
            className="rounded-md border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-gold/20 disabled:opacity-50"
          >
            Unggah & potong
          </button>
          <button
            type="button"
            disabled={!shown || locked}
            onClick={() => openCrop(shown)}
            className="rounded-md border border-stone-200 px-3 py-1.5 text-xs font-semibold text-charcoal/70 hover:border-gold/40 disabled:opacity-50"
          >
            Ubah crop
          </button>
          <button
            type="button"
            disabled={!ownsFile || locked}
            onClick={() => void remove()}
            className="rounded-md border border-stone-200 px-3 py-1.5 text-xs font-semibold text-charcoal/70 hover:border-red-300 hover:text-red-700 disabled:opacity-50"
          >
            Hapus gambar
          </button>
          {downloadHref ? (
            <a
              href={downloadHref}
              className="rounded-md border border-stone-200 px-3 py-1.5 text-xs font-semibold text-charcoal/70 hover:border-gold/40"
            >
              Unduh gambar
            </a>
          ) : (
            <span className="rounded-md border border-stone-200 px-3 py-1.5 text-xs text-charcoal/35">Unduh gambar</span>
          )}
        </div>
      </div>
      {!ownsFile && fallbackHint ? <p className="text-[11px] text-charcoal/50">{fallbackHint}</p> : null}
      {!citySlug.trim() ? (
        <p className="text-[11px] text-charcoal/50">Isi slug destinasi dulu supaya foto bisa diunggah.</p>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) openCrop(file);
        }}
      />
      <PackageHeroCropModal
        open={cropOpen}
        source={source}
        busy={uploading}
        initialPresetId={preset}
        onClose={() => setCropOpen(false)}
        onConfirm={(file) => void upload(file)}
      />
    </div>
  );
}
