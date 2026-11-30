export type InspirationCategory = {
  slug: string;
  label: string;
};

export type InspirationPost = {
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  author: string;
  dateLabel: string;
  image: string;
  featured?: boolean;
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