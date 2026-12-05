"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cropImageToFile, type CropTransform } from "@/lib/admin/crop-image-file";

const FRAME_W = 400;

type AspectPreset = { id: string; label: string; value: number; hint: string };

const PRESETS: AspectPreset[] = [
  { id: "card", label: "Kartu home (4:3)", value: 4 / 3, hint: "Guest favorites & daftar tour" },
  { id: "wide", label: "Lebar (16:9)", value: 16 / 9, hint: "Hero halaman detail" },
];

type Props = {
  open: boolean;
  source: File | string | null;
  busy?: boolean;
  /** Preset id from the list below. Defaults to the tour-card crop. */
  initialPresetId?: string;
  onClose: () => void;
  onConfirm: (file: File) => void;
};

function layoutImage(
  naturalW: number,
  naturalH: number,
  aspect: number,
  transform: CropTransform,
) {
  const frameH = FRAME_W / aspect;
  const baseScale = Math.max(FRAME_W / naturalW, frameH / naturalH);
  const scale = baseScale * Math.max(1, transform.scale);
  const dispW = naturalW * scale;
  const dispH = naturalH * scale;
  const left = (FRAME_W - dispW) / 2 + transform.offsetX;
  const top = (frameH - dispH) / 2 + transform.offsetY;
  return { frameH, dispW, dispH, left, top };
}

export function PackageHeroCropModal({ open, source, busy, initialPresetId = "card", onClose, onConfirm }: Props) {
  const [presetId, setPresetId] = useState(initialPresetId);
  const aspect = PRESETS.find((p) => p.id === presetId)?.value ?? 4 / 3;

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [transform, setTransform] = useState<CropTransform>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setPresetId(initialPresetId);
  }, [open, initialPresetId]);

  useEffect(() => {
    if (!open || !source) {
      setObjectUrl(null);
      return;
    }
    let url: string;
    let revoke = false;
    if (typeof source === "string") {
      url = source;
    } else {
      url = URL.createObjectURL(source);
      revoke = true;
    }
    setObjectUrl(url);
    setTransform({ scale: 1, offsetX: 0, offsetY: 0 });
    setNatural({ w: 0, h: 0 });
    setError(null);
    return () => {
      if (revoke) URL.revokeObjectURL(url);
    };
  }, [open, source]);

  const frameH = FRAME_W / aspect;
  const layout =
    natural.w > 0 ? layoutImage(natural.w, natural.h, aspect, transform) : { dispW: 0, dispH: 0, left: 0, top: 0, frameH };

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (natural.w === 0) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        ox: transform.offsetX,
        oy: transform.offsetY,
      };
    },
    [natural.w, transform.offsetX, transform.offsetY],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      setTransform((t) => ({
        ...t,
        offsetX: dragStart.current.ox + (e.clientX - dragStart.current.x),
        offsetY: dragStart.current.oy + (e.clientY - dragStart.current.y),
      }));
    },
    [dragging],
  );

  const onPointerUp = useCallback(() => setDragging(false), []);

  async function handleConfirm() {
    if (!objectUrl || natural.w === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("load"));
        img.src = objectUrl;
      });
      const originalName = typeof source === "object" && source instanceof File ? source.name : "hero.jpg";
      const usePng = originalName.toLowerCase().endsWith(".png");
      const file = await cropImageToFile(img, aspect, transform, {
        fileName: usePng ? "hero.png" : "hero.jpg",
        mime: usePng ? "image/png" : "image/jpeg",
      });
      onConfirm(file);
    } catch {
      setError("Gagal crop. Coba lagi atau pilih foto lain.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open || !source) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
    >
      <div className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-xl border border-stone-200 bg-white p-5 shadow-xl">
        <h2 id="crop-modal-title" className="font-sans text-base font-semibold text-charcoal">
          Sesuaikan foto
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-charcoal/55">
          Geser untuk atur posisi, zoom untuk memperbesar. Kotak ini sama dengan yang tampil di kartu.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPresetId(p.id);
                setTransform({ scale: 1, offsetX: 0, offsetY: 0 });
              }}
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium ${
                presetId === p.id
                  ? "bg-charcoal text-white"
                  : "border border-stone-200 text-charcoal/70 hover:bg-stone-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-charcoal/45">{PRESETS.find((p) => p.id === presetId)?.hint}</p>

        <div
          className="relative mx-auto mt-4 overflow-hidden rounded-lg border-2 border-gold/60 bg-stone-900 touch-none select-none"
          style={{ width: FRAME_W, height: frameH, maxWidth: "100%" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          {objectUrl ? (
            <img
              src={objectUrl}
              alt=""
              className="pointer-events-none absolute max-w-none"
              style={{
                width: layout.dispW,
                height: layout.dispH,
                left: layout.left,
                top: layout.top,
              }}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNatural({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              draggable={false}
            />
          ) : null}
          {natural.w === 0 ? (
            <span className="absolute inset-0 flex items-center justify-center text-xs text-white/70">
              Memuat…
            </span>
          ) : null}
        </div>

        <label className="mt-4 block text-xs text-charcoal/60">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={transform.scale}
            onChange={(e) => setTransform((t) => ({ ...t, scale: Number(e.target.value) }))}
            className="mt-1 w-full accent-charcoal"
          />
        </label>

        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={submitting || busy}
            onClick={onClose}
            className="rounded-md border border-stone-300 px-4 py-2 text-sm text-charcoal hover:bg-stone-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={natural.w === 0 || submitting || busy}
            onClick={handleConfirm}
            className="rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting || busy ? "Memproses…" : "Simpan & upload"}
          </button>
        </div>
      </div>
    </div>
  );
}