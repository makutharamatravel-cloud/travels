import { type HeroVideoClip, defaultHeroVideoPlaylist } from "@/lib/hero-media";

export type { HeroVideoClip };

export const HERO_VIDEO_SETTINGS_KEY = "hero_video_playlist";

function slugId(label: string, index: number): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return base || `clip-${index + 1}`;
}

export function parseHeroVideoPlaylistJson(raw: string): HeroVideoClip[] {
  if (!raw.trim()) return [...defaultHeroVideoPlaylist];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [...defaultHeroVideoPlaylist];

    const clips: HeroVideoClip[] = [];
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || typeof row !== "object") continue;
      const o = row as Record<string, unknown>;
      const mp4 = String(o.mp4 ?? "").trim();
      if (!mp4) continue;
      const label = String(o.label ?? "").trim() || `Clip ${i + 1}`;
      const poster = String(o.poster ?? "").trim() || defaultHeroVideoPlaylist[0].poster;
      const id = String(o.id ?? "").trim() || slugId(label, i);
      clips.push({ id, mp4, poster, label });
    }

    return clips.length > 0 ? clips : [...defaultHeroVideoPlaylist];
  } catch {
    return [...defaultHeroVideoPlaylist];
  }
}

export function serializeHeroVideoPlaylist(clips: HeroVideoClip[]): string {
  return JSON.stringify(clips, null, 2);
}