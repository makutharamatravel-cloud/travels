export type InspirationCategory = {
  slug: string;
  label: string;
};

export type InspirationPost = {
  slug: string;
  title: string;
  excerpt: string;
  /** Full article text. Blank lines start a new paragraph. */
  body?: string;
  categorySlug: string;
  author: string;
  dateLabel: string;
  image: string;
  featured?: boolean;
  /** When set, the sidebar lists only posts with this flag. */
  popular?: boolean;
};

export type InspirationAdminPost = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  categorySlug: string;
  author: string;
  dateLabel: string;
  imageUrl: string;
  featured: boolean;
  popular: boolean;
  sortOrder: number;
  active: boolean;
};

export type InspirationAdminTag = {
  slug: string;
  label: string;
  sortOrder: number;
};

export type InspirationPageCopy = {
  eyebrow: string;
  title: string;
  titleScript?: string;
  intro: string;
  categories: readonly InspirationCategory[];
  readMore: string;
  searchPlaceholder: string;
  allLabel: string;
  featuredEyebrow: string;
  popularTitle: string;
  spotlightLabel: string;
  noResults: string;
  prevPage: string;
  nextPage: string;
  searchButton: string;
  relatedTitle: string;
  articleCta: string;
  posts: readonly InspirationPost[];
};