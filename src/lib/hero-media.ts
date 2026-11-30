export type HeroVideoClip = {
  id: string;
  mp4: string;
  poster: string;
  label: string;
};

/** Default clips — dipakai jika tab settings kosong. */
export const defaultHeroVideoPlaylist: readonly HeroVideoClip[] = [
  {
    id: "jakarta-aerial",
    mp4: "https://videos.pexels.com/video-files/4508167/4508167-sd_960_540_30fps.mp4",
    poster: "/hero/jakarta-poster.jpg",
    label: "Jakarta skyline · Tom Fisk / Pexels",
  },
  {
    id: "monas-aerial",
    mp4: "https://cdn.pixabay.com/video/2023/05/19/163786-828705244_medium.mp4",
    poster: "/hero/jakarta-monas-poster.jpg",
    label: "Monas & city centre · Javaistan / Pixabay",
  },
  {
    id: "pancoran-morning",
    mp4: "https://cdn.pixabay.com/video/2024/08/04/224827_medium.mp4",
    poster: "/hero/jakarta-pancoran-poster.jpg",
    label: "Pancoran flyover · Javaistan / Pixabay",
  },
  {
    id: "jakarta-streets",
    mp4: "https://videos.pexels.com/video-files/2169880/2169880-sd_960_540_30fps.mp4",
    poster: "/hero/jakarta-streets-poster.jpg",
    label: "City life · Pexels",
  },
] as const;

/** @deprecated Use getHeroVideoPlaylist() — defaults only */
export const heroVideoPlaylist = defaultHeroVideoPlaylist;

export const heroVideo = defaultHeroVideoPlaylist[0];