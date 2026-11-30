import { AdminShell } from "@/components/admin/AdminShell";
import { HeroVideosEditor } from "@/components/admin/HeroVideosEditor";
import { HERO_VIDEO_SETTINGS_KEY } from "@/lib/hero/hero-video-settings";
import { getSettingsMap } from "@/lib/sheets/settings";

export const instant = false;

export default async function AdminHeroVideosPage() {
  const map = await getSettingsMap();
  const raw = map.get(HERO_VIDEO_SETTINGS_KEY.toLowerCase()) ?? "";

  return (
    <AdminShell
      title="Landing video"
      description="Atur playlist video background homepage — URL MP4 & poster. Tersimpan di Google Sheet tab settings."
    >
      <HeroVideosEditor settingsRaw={raw} />
    </AdminShell>
  );
}