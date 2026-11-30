export type HomeDestination = {
  slug: string;
  name: string;
  body: string;
  image: string;
  href: string;
  cta: string;
  /** Tamu bisa pesan / halaman destinasi aktif */
  available: boolean;
  /** Tampil di homepage & peta */
  active: boolean;
  mapX: number;
  mapY: number;
  sortOrder: number;
};