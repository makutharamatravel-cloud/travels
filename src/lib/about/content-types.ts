export type AboutPoint = {
  title: string;
  body: string;
};

export type AboutTag = {
  slug: string;
  label: string;
  sortOrder: number;
};

export type AboutPhoto = {
  id: string;
  imageUrl: string;
  caption: string;
  tagSlug: string;
  span: 1 | 2 | 3;
  sortOrder: number;
};

export type AboutStore = {
  points: AboutPoint[];
  galleryTitle: string;
  galleryIntro: string;
  tags: AboutTag[];
  photos: AboutPhoto[];
};

export type AboutGalleryItem = {
  id: string;
  src: string;
  caption: string;
  tagSlug: string;
  span?: 1 | 2 | 3;
};
