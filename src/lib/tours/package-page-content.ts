import { splitPipeList } from "@/lib/pipe-list";
import type { TourItineraryStop } from "@/lib/tours/itinerary-types";

export type PackageStopDraft = {
  title_en: string;
  body_en: string;
  title_id: string;
  body_id: string;
  map_query: string;
};

export type PackageFaqDraft = {
  q_en: string;
  a_en: string;
  q_id: string;
  a_id: string;
};

export type PackagePageSeed = {
  stops_json: string;
  excludes_en: string;
  excludes_id: string;
  faq_json: string;
};

export type LocalizedPackagePage = {
  stops: TourItineraryStop[];
  excludes: string[];
  faq: { q: string; a: string }[];
};

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function blankStop(): PackageStopDraft {
  return { title_en: "", body_en: "", title_id: "", body_id: "", map_query: "" };
}

export function blankFaq(): PackageFaqDraft {
  return { q_en: "", a_en: "", q_id: "", a_id: "" };
}

export function parseStops(raw: string | undefined): PackageStopDraft[] {
  if (!raw?.trim()) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.map((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      return {
        title_en: text(row.title_en),
        body_en: text(row.body_en),
        title_id: text(row.title_id),
        body_id: text(row.body_id),
        map_query: text(row.map_query),
      };
    });
  } catch {
    return [];
  }
}

export function parseFaq(raw: string | undefined): PackageFaqDraft[] {
  if (!raw?.trim()) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.map((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      return {
        q_en: text(row.q_en),
        a_en: text(row.a_en),
        q_id: text(row.q_id),
        a_id: text(row.a_id),
      };
    });
  } catch {
    return [];
  }
}

export function serializeStops(stops: PackageStopDraft[]): string {
  return JSON.stringify(stops);
}

export function serializeFaq(faq: PackageFaqDraft[]): string {
  return JSON.stringify(faq);
}

function filled(value: string): boolean {
  return value.trim().length > 0;
}

function pickLang(preferred: string, fallback: string): string {
  return preferred.trim() || fallback.trim();
}

export function localizePackagePage(
  row: Record<string, string | undefined>,
  locale: "en" | "id",
): LocalizedPackagePage {
  const id = locale === "id";
  const stops = parseStops(row.stops_json)
    .map((stop) => ({
      title: pickLang(id ? stop.title_id : stop.title_en, stop.title_en),
      body: pickLang(id ? stop.body_id : stop.body_en, stop.body_en),
      mapQuery: stop.map_query.trim() || undefined,
    }))
    .filter((stop) => stop.title || stop.body);
  const excludesRaw = id ? row.excludes_id || row.excludes_en || "" : row.excludes_en || row.excludes_id || "";
  const faq = parseFaq(row.faq_json)
    .map((item) => ({
      q: pickLang(id ? item.q_id : item.q_en, item.q_en),
      a: pickLang(id ? item.a_id : item.a_en, item.a_en),
    }))
    .filter((item) => item.q && item.a);
  return { stops, excludes: splitPipeList(excludesRaw), faq };
}

/** One admin field. Empty English copies Indonesian, then both columns store the same text. */
export function collapseToSingleLocale<T extends Record<string, string>>(row: T): T {
  const stops = parseStops(row.stops_json).map((stop) => {
    const title = stop.title_en.trim() || stop.title_id.trim();
    const body = stop.body_en.trim() || stop.body_id.trim();
    return { ...stop, title_en: title, title_id: title, body_en: body, body_id: body };
  });
  const faq = parseFaq(row.faq_json).map((item) => {
    const q = item.q_en.trim() || item.q_id.trim();
    const a = item.a_en.trim() || item.a_id.trim();
    return { ...item, q_en: q, q_id: q, a_en: a, a_id: a };
  });
  const title = (row.title_en ?? "").trim() || (row.title_id ?? "").trim();
  const description = (row.description_en ?? "").trim() || (row.description_id ?? "").trim();
  const features = (row.features ?? "").trim() || (row.features_id ?? "").trim();
  const excludes = (row.excludes_en ?? "").trim() || (row.excludes_id ?? "").trim();
  return {
    ...row,
    title_en: title,
    title_id: title,
    description_en: description,
    description_id: description,
    features,
    features_id: features,
    excludes_en: excludes,
    excludes_id: excludes,
    stops_json: serializeStops(stops),
    faq_json: serializeFaq(faq),
  };
}

export function compactPackagePageFields(row: Record<string, string | undefined>): PackagePageSeed {
  const stops = parseStops(row.stops_json).filter((stop) =>
    [stop.title_en, stop.body_en, stop.title_id, stop.body_id, stop.map_query].some(filled),
  );
  const faq = parseFaq(row.faq_json).filter((item) =>
    [item.q_en, item.a_en, item.q_id, item.a_id].some(filled),
  );
  return {
    stops_json: serializeStops(stops),
    excludes_en: splitPipeList(row.excludes_en ?? "").join("|"),
    excludes_id: splitPipeList(row.excludes_id ?? "").join("|"),
    faq_json: serializeFaq(faq),
  };
}

export function validatePackagePageContent(row: Record<string, string | undefined>): string | null {
  if (!row.description_en?.trim()) return "Deskripsi / overview wajib diisi.";
  if (splitPipeList(row.features ?? "").length === 0) {
    return "Isi minimal satu poin Yang termasuk.";
  }
  const stops = parseStops(row.stops_json);
  if (stops.length === 0) return "Isi minimal satu perhentian itinerary.";
  if (stops.some((stop) => !stop.title_en.trim() || !stop.body_en.trim())) {
    return "Setiap perhentian itinerary wajib punya judul dan penjelasan.";
  }
  if (splitPipeList(row.excludes_en ?? "").length === 0) {
    return "Isi minimal satu poin Tidak termasuk.";
  }
  const faq = parseFaq(row.faq_json).filter((item) =>
    [item.q_en, item.a_en, item.q_id, item.a_id].some((value) => value.trim()),
  );
  if (faq.some((item) => !item.q_en.trim() || !item.a_en.trim())) {
    return "Setiap FAQ yang diisi wajib punya pertanyaan dan jawaban.";
  }
  return null;
}

function hasStopContent(raw: string | undefined): boolean {
  return parseStops(raw).some((stop) => stop.title_en.trim() || stop.body_en.trim());
}

function hasFaqContent(raw: string | undefined): boolean {
  return parseFaq(raw).some((item) => item.q_en.trim() || item.a_en.trim());
}

export function withPageSeed<T extends Record<string, string>>(
  row: T,
  seeds: Record<string, PackagePageSeed>,
): T {
  const slug = row.slug?.trim();
  const seed = slug ? seeds[slug] : undefined;
  if (!seed) {
    return {
      ...row,
      stops_json: row.stops_json?.trim() ? row.stops_json : serializeStops([blankStop()]),
      faq_json: row.faq_json?.trim() ? row.faq_json : serializeFaq([blankFaq()]),
    };
  }
  return {
    ...row,
    stops_json: hasStopContent(row.stops_json) ? row.stops_json : seed.stops_json,
    excludes_en: row.excludes_en?.trim() ? row.excludes_en : seed.excludes_en,
    excludes_id: row.excludes_id?.trim() ? row.excludes_id : seed.excludes_id,
    faq_json: hasFaqContent(row.faq_json) ? row.faq_json : seed.faq_json,
  };
}
