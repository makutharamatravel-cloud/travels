export type CityProfileFact = {
  label: string;
  value: string;
  hint?: string;
};

export type CityTransportMode = {
  title: string;
  body: string;
};

export type CityLandmark = {
  rank: number;
  title: string;
  rating?: number;
  body: string;
  mapsQuery?: string;
  /** Own thumbnail. Empty falls back to the gallery image at this rank, then the city hero. */
  image?: string;
  /** Stable upload filename slot under public/destinations. */
  imageSlot?: string;
};

export type CityGalleryItem = {
  title: string;
  image: string;
  imageSlot?: string;
};

export type CityTestimonial = {
  quote: string;
  name: string;
  place: string;
};

export type CityWeatherSeasonTip = {
  id: string;
  title: string;
  body: string;
  pack: string[];
  icon?: string;
};

export type CityTravelerInsight = {
  title: string;
  body: string;
  icon?: string;
};

export type DestinationCityProfile = {
  slug: string;
  heroEyebrow: string;
  heroTitle: string;
  heroIntro: string;
  heroImage: string;
  /** MP4/WebM URL or local path; set "none" to disable video */
  heroVideoUrl?: string;
  /** Shown while video loads; defaults to heroImage */
  heroVideoPoster?: string;
  ctaTours: string;
  ctaInquire: string;
  trustBadges: string[];
  toursTitle: string;
  toursIntro: string;
  profileTitle: string;
  profileIntro: string;
  facts: CityProfileFact[];
  /** Photo on the at-a-glance map card. Empty uses heroImage. */
  glanceImage?: string;
  mapsQuery: string;
  transportTitle: string;
  transportIntro: string;
  transportModes: CityTransportMode[];
  /** Photo on the car-rental card. Empty uses heroImage. */
  transportImage?: string;
  logisticsTitle: string;
  districtsTitle: string;
  districts: string[];
  landmarksTitle: string;
  landmarks: CityLandmark[];
  galleryTitle: string;
  gallery: CityGalleryItem[];
  testimonialsTitle: string;
  testimonials: CityTestimonial[];
  exploreOthersTitle: string;
  latitude: number;
  longitude: number;
  /** IANA timezone, e.g. Asia/Jakarta */
  timezone?: string;
  weatherSeasonTips?: CityWeatherSeasonTip[];
  travelerInsights?: CityTravelerInsight[];
};