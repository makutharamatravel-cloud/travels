/** Foto studio — simpan file di public/about/gallery/ (salinan dari src/Gallery/). */
export type StudioGalleryCategory = "wayang" | "workshop" | "performance" | "studio";

export type StudioGalleryItem = {
  id: string;
  src: string;
  category: StudioGalleryCategory;
  alt: { id: string; en: string };
  span?: 1 | 2 | 3;
};

export const studioGalleryItems: StudioGalleryItem[] = [
  {
    id: "wayang-golek-wall",
    src: "/about/gallery/caption.jpg",
    category: "wayang",
    span: 3,
    alt: {
      id: "Dinding wayang golek — koleksi karakter di Makutharama",
      en: "Wall of wayang golek characters at Makutharama",
    },
  },
  {
    id: "shadow-show",
    src: "/about/gallery/maxresdefault.jpg",
    category: "performance",
    span: 3,
    alt: {
      id: "Wayang kulit di layar bercahaya — pertunjukan bayangan",
      en: "Lit-screen wayang kulit shadow performance",
    },
  },
  {
    id: "mask-workshop",
    src: "/about/gallery/makutharama-puppet-studio.jpg",
    category: "workshop",
    span: 2,
    alt: {
      id: "Workshop melukis topeng bersama pengrajin studio",
      en: "Mask-painting workshop with studio craftsmen",
    },
  },
  {
    id: "group-workshop",
    src: "/about/gallery/workshop-at-puppet-studio.jpg",
    category: "workshop",
    span: 2,
    alt: {
      id: "Tamu foto bersama wayang di bengkel Makutharama",
      en: "Guests posing with puppets in the workshop",
    },
  },
  {
    id: "storefront-street",
    src: "/about/gallery/front-view-of-the-local.jpg",
    category: "studio",
    span: 2,
    alt: {
      id: "Ondel-ondel dan suasana Kota Tua di depan studio",
      en: "Ondel-ondel and Old Town street outside the studio",
    },
  },
  {
    id: "performance-2",
    src: "/about/gallery/maxresdefault-1.jpg",
    category: "performance",
    alt: {
      id: "Pentas wayang di Makutharama Puppet Studio",
      en: "Wayang show at Makutharama Puppet Studio",
    },
  },
  {
    id: "video-thumb",
    src: "/about/gallery/hqdefault.jpg",
    category: "performance",
    alt: {
      id: "Suasana pertunjukan wayang kulit",
      en: "Wayang kulit performance atmosphere",
    },
  },
  {
    id: "promo-1",
    src: "/about/gallery/don-t-miss-it-you-must.jpg",
    category: "studio",
    alt: {
      id: "Kunjungan ke Makutharama — pengalaman tamu",
      en: "Visit Makutharama — guest experience",
    },
  },
  {
    id: "promo-2",
    src: "/about/gallery/don-t-miss-it-you-must-1.jpg",
    category: "studio",
    alt: {
      id: "Interior studio wayang — koleksi dan vitrine",
      en: "Puppet studio interior — displays and cases",
    },
  },
  {
    id: "promo-3",
    src: "/about/gallery/don-t-miss-it-you-must-2.jpg",
    category: "workshop",
    alt: {
      id: "Aktivitas bengkel dan demo wayang untuk tamu",
      en: "Workshop activity and puppet demos for guests",
    },
  },
  {
    id: "photo-8247",
    src: "/about/gallery/o0810108014379248247.jpg",
    category: "wayang",
    alt: {
      id: "Detail wayang dan kerajinan kulit kerbau",
      en: "Leather puppet craft details",
    },
  },
  {
    id: "photo-8302",
    src: "/about/gallery/o0810108014379248302.jpg",
    category: "wayang",
    alt: {
      id: "Karakter wayang koleksi Makutharama",
      en: "Makutharama puppet character collection",
    },
  },
  {
    id: "gallery-a",
    src: "/about/gallery/oip-1.webp",
    category: "studio",
    alt: { id: "Suasana studio Makutharama", en: "Makutharama studio atmosphere" },
  },
  {
    id: "gallery-b",
    src: "/about/gallery/oip-2.webp",
    category: "workshop",
    alt: { id: "Tamu dan pengrajin di bengkel wayang", en: "Guests and artisans in the workshop" },
  },
  {
    id: "gallery-c",
    src: "/about/gallery/oip-3.webp",
    category: "performance",
    alt: { id: "Pertunjukan dan layar wayang", en: "Performance and wayang screen" },
  },
  {
    id: "gallery-d",
    src: "/about/gallery/oip-4.webp",
    category: "wayang",
    alt: { id: "Koleksi wayang golek dan kulit", en: "Golek and kulit puppet collection" },
  },
  {
    id: "gallery-e",
    src: "/about/gallery/qwry54li1hmwd7onfojrolqs2w68gwhnqkgxyvvvg7.webp",
    category: "studio",
    alt: { id: "Ruang studio di Gedung Kerta Niaga", en: "Studio room in Kerta Niaga building" },
  },
  {
    id: "gallery-f",
    src: "/about/gallery/qwry54li1hmwd7onfpmdy7wyraodxumnrqr0nhekoy.webp",
    category: "workshop",
    alt: { id: "Demo membuat wayang untuk pengunjung", en: "Puppet-making demo for visitors" },
  },
];