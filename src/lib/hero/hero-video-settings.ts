import "server-only";

import { cache } from "react";
import { getSetting } from "@/lib/sheets/settings";
import {
  type HeroVideoClip,
  HERO_VIDEO_SETTINGS_KEY,
  parseHeroVideoPlaylistJson,
} from "@/lib/hero/hero-video-playlist";

export { HERO_VIDEO_SETTINGS_KEY, parseHeroVideoPlaylistJson, serializeHeroVideoPlaylist } from "@/lib/hero/hero-video-playlist";

export const getHeroVideoPlaylist = cache(async (): Promise<readonly HeroVideoClip[]> => {
  try {
    const raw = await getSetting(HERO_VIDEO_SETTINGS_KEY, "");
    return parseHeroVideoPlaylistJson(raw);
  } catch {
    return parseHeroVideoPlaylistJson("");
  }
});