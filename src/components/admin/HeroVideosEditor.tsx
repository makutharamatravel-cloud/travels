"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  HERO_VIDEO_SETTINGS_KEY,
  parseHeroVideoPlaylistJson,
  serializeHeroVideoPlaylist,
} from "@/lib/hero/hero-video-playlist";
import type { HeroVideoClip } from "@/lib/hero-media";
import { defaultHeroVideoPlaylist } from "@/lib/hero-media";

type Props = {
  settingsRaw: string;
};

function emptyClip(): HeroVideoClip {
  return {
    id: `clip-${Date.now()}`,
    mp4: "",
    poster: defaultHeroVideoPlaylist[0].poster,
    label: "",
  };
}

export function HeroVideosEditor({ settingsRaw }: Props) {
  const router = useRouter();
  const [clips, setClips] = useState<HeroVideoClip[]>(() =>
    parseHeroVideoPlaylistJson(settingsRaw),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function updateAt(index: number, patch: Partial<HeroVideoClip>) {
    setClips((list) => list.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  function move(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= clips.length) return;
    setClips((list) => {
      const copy = [...list];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item!);
      return copy;
    });
  }

  function removeAt(index: number) {
    setClips((list) => list.filter((_, i) => i !== index));
  }

  async function save() {
    const cleaned = clips.filter((c) => c.mp4.trim());
    if (cleaned.length === 0) {
      setMessage("Minimal satu video dengan URL MP4.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          [HERO_VIDEO_SETTINGS_KEY]: serializeHeroVideoPlaylist(cleaned),
        },
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Gagal menyimpan.");
      return;
    }
    setClips(cleaned);
    setMessage("Video landing tersimpan. Refresh halaman depan untuk melihat.");
    router.refresh();
  }

  function restoreDefaults() {
    setClips([...defaultHeroVideoPlaylist]);
  }

  return (
    <div className="max-w-3xl space-y-5 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <p className="text-sm text-charcoal/60">
        Playlist video background homepage — disimpan di tab <strong>settings</strong> (
        <code className="font-mono text-xs">{HERO_VIDEO_SETTINGS_KEY}</code>). URL MP4 +
        poster (opsional). Urutan = rotasi di landing.
      </p>

      <ul className="space-y-4">
        {clips.map((clip, index) => (
          <li
            key={`${clip.id}-${index}`}
            className="rounded-md border border-stone-200 bg-stone-50/80 p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-sans text-xs font-semibold text-charcoal/70">
                #{index + 1}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="rounded border border-stone-300 px-2 py-1 text-xs hover:border-charcoal/40"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="rounded border border-stone-300 px-2 py-1 text-xs hover:border-charcoal/40"
                  onClick={() => move(index, 1)}
                  disabled={index === clips.length - 1}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="rounded border border-stone-300 px-2 py-1 text-xs text-red-700 hover:border-red-300"
                  onClick={() => removeAt(index)}
                >
                  Hapus
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                <span className="text-xs text-charcoal/55">Label (admin / aksesibilitas)</span>
                <input
                  className="input-admin mt-1 w-full"
                  value={clip.label}
                  onChange={(e) => updateAt(index, { label: e.target.value })}
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="text-xs text-charcoal/55">URL video MP4 *</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={clip.mp4}
                  onChange={(e) => updateAt(index, { mp4: e.target.value })}
                  placeholder="https://..."
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="text-xs text-charcoal/55">URL poster (jpg/png) atau path /hero/...</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={clip.poster}
                  onChange={(e) => updateAt(index, { poster: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                <span className="text-xs text-charcoal/55">ID (unik)</span>
                <input
                  className="input-admin mt-1 w-full font-mono text-xs"
                  value={clip.id}
                  onChange={(e) => updateAt(index, { id: e.target.value })}
                />
              </label>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-md border border-stone-300 px-4 py-2 text-sm hover:border-charcoal/40"
          onClick={() => setClips((c) => [...c, emptyClip()])}
        >
          + Tambah video
        </button>
        <button
          type="button"
          className="rounded-md border border-stone-300 px-4 py-2 text-sm hover:border-charcoal/40"
          onClick={restoreDefaults}
        >
          Pulihkan default
        </button>
        <button
          type="button"
          className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
          onClick={() => void save()}
          disabled={busy}
        >
          {busy ? "Menyimpan…" : "Simpan playlist"}
        </button>
      </div>

      {message ? <p className="text-sm text-charcoal/75">{message}</p> : null}
    </div>
  );
}