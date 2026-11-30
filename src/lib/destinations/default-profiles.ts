import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import type { Locale } from "@/i18n/config";
import { defaultHeroVideoPlaylist } from "@/lib/hero-media";

const JAKARTA_DEFAULT_HERO_VIDEO = defaultHeroVideoPlaylist[0]!.mp4;
const JAKARTA_DEFAULT_HERO_POSTER = "/hero/jakarta-evening-poster.jpg";

const JAKARTA_EN: DestinationCityProfile = {
  slug: "jakarta",
  heroEyebrow: "Jakarta city profile & tour guide",
  heroTitle: "Explore Jakarta without worry",
  heroIntro:
    "Navigate Indonesia's vibrant capital with comfort, safety, and ease—heritage days from Makutharama Puppet Studio with licensed guides and premium vehicles.",
  heroImage: JAKARTA_DEFAULT_HERO_POSTER,
  heroVideoUrl: JAKARTA_DEFAULT_HERO_VIDEO,
  heroVideoPoster: JAKARTA_DEFAULT_HERO_POSTER,
  ctaTours: "Explore Jakarta tours",
  ctaInquire: "Inquire custom tour",
  trustBadges: ["Licensed local guides", "Private clean vehicles", "#1 rated Jakarta tours"],
  toursTitle: "Tour packages",
  toursIntro: "Curated private and shared Jakarta tours with licensed guides and Makutharama studio time.",
  profileTitle: "Jakarta at a glance",
  profileIntro: "Key facts to plan your trip, from airports to getting around.",
  facts: [
    { label: "Nickname", value: "The Big Durian" },
    { label: "Population", value: "12.5M+", hint: "Greater Jakarta metro" },
    { label: "Area", value: "661.5 km²" },
    {
      label: "Airport",
      value: "Soekarno–Hatta (CGK)",
      hint: "Halim (HLP) for select domestic",
    },
    { label: "Coordinates", value: "6.2088° S · 106.8456° E" },
    { label: "Dial / time", value: "+62 21 · GMT+7 (WIB)" },
  ],
  mapsQuery: "Jakarta+Indonesia",
  transportTitle: "Transportation options",
  transportIntro: "Prefer door-to-door? Add a private car with driver on any tour.",
  transportModes: [
    {
      title: "Jakarta MRT",
      body: "Underground and elevated line from Lebak Bulus to Bundaran HI through the CBD.",
    },
    {
      title: "TransJakarta",
      body: "BRT network linking major corridors across the metro.",
    },
    {
      title: "Grab / Gojek",
      body: "Ride-hailing for motorbikes and cars—practical in urban traffic.",
    },
    {
      title: "Blue Bird taxi",
      body: "Metered taxis and premium fleets, reliable 24/7.",
    },
    {
      title: "KRL Commuter",
      body: "Electric trains from Bogor, Depok, Tangerang, and Bekasi into the center.",
    },
  ],
  logisticsTitle: "Essential travel logistics",
  districtsTitle: "District list",
  districts: [
    "Gambir",
    "Menteng",
    "Kebayoran Baru",
    "Kuningan",
    "Sudirman",
    "Ancol",
    "Tanah Abang",
    "Kemayoran",
    "Senayan",
    "Pluit",
    "Kelapa Gading",
  ],
  landmarksTitle: "Must-visit attractions",
  landmarks: [
    {
      rank: 1,
      title: "National Monument (Monas)",
      rating: 4.9,
      body: "132-meter symbol of independence with a gold flame and city views from the top.",
      mapsQuery: "Monas+Jakarta",
    },
    {
      rank: 2,
      title: "Masjid Istiqlal",
      rating: 4.8,
      body: "Southeast Asia's largest mosque, facing Jakarta Cathedral in a symbol of harmony.",
      mapsQuery: "Istiqlal+Mosque+Jakarta",
    },
    {
      rank: 3,
      title: "Jakarta Cathedral",
      rating: 4.9,
      body: "Neo-gothic landmark from 1901, steps from Istiqlal.",
      mapsQuery: "Jakarta+Cathedral",
    },
    {
      rank: 4,
      title: "Kota Tua (Old Batavia)",
      rating: 4.6,
      body: "Colonial squares, museums, and cobblestones at the old port city.",
      mapsQuery: "Kota+Tua+Jakarta",
    },
    {
      rank: 5,
      title: "Makutharama Puppet Studio",
      rating: 5,
      body: "Living wayang craft, Ramayana & Mahabharata stories where puppets are made—not displayed.",
      mapsQuery: "Makutharama+Puppet+Studio+Jakarta",
    },
  ],
  galleryTitle: "Discover the sights",
  gallery: [
    { title: "City skyline & Monas", image: "/journeys/jakarta-full-day.jpg" },
    { title: "Grand Istiqlal Mosque", image: "/hero/jakarta-monas-poster.jpg" },
    { title: "Old Batavia heritage", image: "/hero/jakarta-streets-poster.jpg" },
    { title: "Wayang at Makutharama", image: "/wayang/rama-and-shinta.jpg" },
    { title: "Evening over Jakarta", image: "/hero/jakarta-evening-poster.jpg" },
    { title: "Pancoran & avenues", image: "/hero/jakarta-pancoran-poster.jpg" },
    { title: "Half-day tour highlights", image: "/journeys/jakarta-half-day.jpg" },
    { title: "Jakarta from above", image: "/hero/jakarta-poster.jpg" },
    { title: "Hanoman & classical tales", image: "/wayang/hanoman.jpg" },
    { title: "Arjuna & Srikandi", image: "/wayang/arjuna-and-srikandi.jpg" },
    { title: "Tree of life motif", image: "/wayang/tree-of-life.jpg" },
    { title: "Heritage studio craft", image: "/wayang/semar.jpg" },
  ],
  testimonialsTitle: "Traveler stories",
  testimonials: [
    {
      quote:
        "Exploring Jakarta with Makutharama was seamless—the studio visit changed how we see the city.",
      name: "Liam D.",
      place: "United Kingdom",
    },
    {
      quote: "Punctual guide, spotless car, and stories that connected Monas, Istiqlal, and Kota Tua.",
      name: "Sarah & Hiroshi",
      place: "Japan",
    },
    {
      quote: "Our family loved the slow pace and the wayang workshop—nothing like a generic city tour.",
      name: "Elena R.",
      place: "Germany",
    },
  ],
  exploreOthersTitle: "Explore other destinations",
  latitude: -6.2088,
  longitude: 106.8456,
  timezone: "Asia/Jakarta",
  weatherSeasonTips: [
    {
      id: "dry",
      title: "Dry season (Jun–Sep)",
      body: "Hotter days, strong sun—plan outdoor sights for morning or late afternoon.",
      pack: ["Light breathable clothing", "Sunscreen & hat", "Water bottle", "Small umbrella (sudden showers still happen)"],
    },
    {
      id: "wet",
      title: "Rainy season (Oct–May)",
      body: "Afternoon downpours are common—build buffer time and favour covered routes.",
      pack: ["Compact umbrella", "Quick-dry layers", "Waterproof pouch for phone", "Slip-resistant shoes"],
    },
    {
      id: "year",
      title: "Any time in Jakarta",
      body: "Malls, mosques, and studios may have dress or etiquette expectations.",
      pack: ["Modest layers for religious sites", "Light cardigan for AC", "Cash (rupiah) for small vendors", "Hotel address in Indonesian"],
    },
  ],
  travelerInsights: [
    {
      title: "Rush hours",
      body: "Peak traffic is roughly 07:00–09:00 and 17:00–20:00 on weekdays—private tours help you use those hours wisely.",
    },
    {
      title: "Friday midday",
      body: "Around 12:00, some roads near large mosques get busier during Friday prayers—your guide can adjust the route.",
    },
    {
      title: "Language",
      body: "Bahasa Indonesia is widely spoken; English is common in hotels, malls, and Makutharama tours.",
    },
    {
      title: "Tipping",
      body: "Not mandatory in Jakarta, but appreciated for excellent guiding and long driving days.",
    },
    {
      title: "Monsoon mindset",
      body: "Rain rarely lasts all day—many itineraries pause for coffee or museum time, then continue when skies clear.",
    },
  ],
};

const JAKARTA_ID: DestinationCityProfile = {
  ...JAKARTA_EN,
  heroEyebrow: "Profil kota & panduan tur Jakarta",
  heroTitle: "Jelajahi Jakarta dengan tenang",
  heroIntro:
    "Kenali ibu kota yang dinamis dengan nyaman dan aman—hari warisan dari Studio Wayang Makutharama, pemandu berlisensi, dan kendaraan premium.",
  ctaTours: "Lihat tur Jakarta",
  ctaInquire: "Tur kustom",
  trustBadges: ["Pemandu lokal berlisensi", "Kendaraan bersih", "Tur Jakarta paling direkomendasikan"],
  toursTitle: "Paket tur",
  toursIntro: "Tur Jakarta kurasi dengan pemandu dan waktu di studio Makutharama.",
  profileTitle: "Jakarta sekilas",
  profileIntro: "Fakta penting untuk merencanakan perjalanan.",
  facts: [
    { label: "Julukan", value: "Durian Raksasa" },
    { label: "Populasi", value: "12,5 juta+", hint: "Area metropolitan Jabodetabek" },
    { label: "Luas", value: "661,5 km²" },
    { label: "Bandara", value: "Soekarno–Hatta (CGK)", hint: "Halim untuk domestik tertentu" },
    { label: "Koordinat", value: "6,2088° S · 106,8456° T" },
    { label: "Tel / waktu", value: "+62 21 · GMT+7 (WIB)" },
  ],
  transportTitle: "Opsi transportasi",
  transportIntro: "Lebih suka door-to-door? Tambahkan mobil pribadi + sopir pada tur mana pun.",
  transportModes: JAKARTA_EN.transportModes.map((m, i) => ({
    ...m,
    title: ["MRT Jakarta", "TransJakarta", "Grab / Gojek", "Taksi Blue Bird", "KRL Commuter"][i] ?? m.title,
    body: [
      "Rel bawah tanah dan elevated dari Lebak Bulus ke Bundaran HI.",
      "Jaringan BRT di koridor utama metropolitan.",
      "Ojek dan mobil online—praktis di kemacetan.",
      "Taksi bermeter tepercaya 24 jam.",
      "Kereta listrik dari Bogor, Depok, Tangerang, Bekasi.",
    ][i] ?? m.body,
  })),
  logisticsTitle: "Logistik penting",
  districtsTitle: "Daftar kecamatan",
  landmarksTitle: "Atraksi wajib",
  landmarks: JAKARTA_EN.landmarks.map((l, i) => ({
    ...l,
    title: [
      "Monumen Nasional (Monas)",
      "Masjid Istiqlal",
      "Katedral Jakarta",
      "Kota Tua (Batavia Lama)",
      "Studio Wayang Makutharama",
    ][i] ?? l.title,
    body: [
      "Monumen 132 m dengan api emas dan pemandangan kota.",
      "Masjid terbesar di Asia Tenggara, berhadapan dengan Katedral.",
      "Landmark neo-gothic dari tahun 1901.",
      "Alun-alun kolonial, museum, dan pelabuhan tua.",
      "Kerajinan wayang hidup dan cerita Ramayana & Mahabharata.",
    ][i] ?? l.body,
  })),
  galleryTitle: "Sorotan kota",
  gallery: JAKARTA_EN.gallery.map((g, i) => ({
    ...g,
    title: [
      "Skyline & Monas",
      "Masjid Istiqlal",
      "Warisan Kota Tua",
      "Wayang Makutharama",
      "Senja di Jakarta",
      "Pancoran & sudut kota",
      "Sorotan tur setengah hari",
      "Jakarta dari udara",
      "Hanoman & kisah klasik",
      "Arjuna & Srikandi",
      "Motif pohon kehidupan",
      "Kerajinan studio warisan",
    ][i] ?? g.title,
  })),
  testimonialsTitle: "Kisah pelancong",
  testimonials: [
    {
      quote: "Kunjungan studio mengubah cara kami melihat Jakarta—lancar dari awal sampai akhir.",
      name: "Liam D.",
      place: "Inggris",
    },
    {
      quote: "Pemandu tepat waktu, mobil bersih, cerita yang menyambung Monas, Istiqlal, dan Kota Tua.",
      name: "Sarah & Hiroshi",
      place: "Jepang",
    },
    {
      quote: "Keluarga kami suka tempo santai dan bengkel wayang—bukan tur kota biasa.",
      name: "Elena R.",
      place: "Jerman",
    },
  ],
  exploreOthersTitle: "Destinasi lain di Indonesia",
  weatherSeasonTips: [
    {
      id: "dry",
      title: "Musim kemarau (Jun–Sep)",
      body: "Hari lebih panas—atur Monas atau kawasan terbuka di pagi atau sore.",
      pack: ["Pakaian tipis & nyaman", "Sunscreen & topi", "Botol air", "Payung lipat (hujan mendadak tetap mungkin)"],
    },
    {
      id: "wet",
      title: "Musim hujan (Okt–Mei)",
      body: "Hujan sore sering turun—sisakan waktu cadangan dan rute yang ada atapnya.",
      pack: ["Payung kompak", "Lapisan cepat kering", "Kantong anti air untuk HP", "Alas kaki anti selip"],
    },
    {
      id: "year",
      title: "Kapan saja",
      body: "Mall, masjid, dan studio punya ekspektasi sopan santun dan berpakaian.",
      pack: ["Lapisan sopan untuk tempat ibadah", "Cardigan tipis untuk AC", "Uang tunai rupiah", "Alamat hotel berbahasa Indonesia"],
    },
  ],
  travelerInsights: [
    {
      title: "Jam sibuk",
      body: "Kemacetan puncak kira-kira 07.00–09.00 dan 17.00–20.00 di hari kerja—tur privat memanfaatkan waktu lebih baik.",
    },
    {
      title: "Jumat siang",
      body: "Sekitar pukul 12.00 jalan dekat masjid besar bisa lebih padat saat salat Jumat—rute disesuaikan pemandu.",
    },
    {
      title: "Bahasa",
      body: "Bahasa Indonesia luas dipakai; Inggris umum di hotel, mall, dan tur Makutharama.",
    },
    {
      title: "Tip",
      body: "Tidak wajib, tetapi disukai untuk pemandu dan sopir yang luar biasa.",
    },
    {
      title: "Hujan tak seharian",
      body: "Sering reda setelah 1–2 jam—itinerari bisa jeda kopi atau museum lalu lanjut.",
    },
  ],
};

const BY_LOCALE: Record<Locale, Record<string, DestinationCityProfile>> = {
  en: { jakarta: JAKARTA_EN },
  id: { jakarta: JAKARTA_ID },
};

export function defaultCityProfile(slug: string, locale: Locale): DestinationCityProfile | null {
  return BY_LOCALE[locale][slug] ?? BY_LOCALE.en[slug] ?? null;
}