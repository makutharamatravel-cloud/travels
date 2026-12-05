import { getDictionary } from "@/i18n/get-dictionary";
import {
  serializeFaq,
  serializeStops,
  type PackageFaqDraft,
  type PackagePageSeed,
  type PackageStopDraft,
} from "@/lib/tours/package-page-content";

/** Existing hardcoded tour pages, so the editor opens with their current copy. */
export function packagePageSeeds(): Record<string, PackagePageSeed> {
  const en = getDictionary("en").tourDetails;
  const id = getDictionary("id").tourDetails;
  const seeds: Record<string, PackagePageSeed> = {};

  for (const slug of Object.keys(en) as (keyof typeof en)[]) {
    const enDetail = en[slug];
    const idDetail = slug in id ? id[slug as keyof typeof id] : undefined;
    const stops: PackageStopDraft[] = enDetail.stops.map((stop, index) => ({
      title_en: stop.title,
      body_en: stop.body,
      title_id: idDetail?.stops[index]?.title ?? "",
      body_id: idDetail?.stops[index]?.body ?? "",
      map_query: stop.mapQuery ?? "",
    }));
    const faq: PackageFaqDraft[] = enDetail.faq.map((item, index) => ({
      q_en: item.q,
      a_en: item.a,
      q_id: idDetail?.faq[index]?.q ?? "",
      a_id: idDetail?.faq[index]?.a ?? "",
    }));
    seeds[slug] = {
      stops_json: serializeStops(stops),
      excludes_en: enDetail.excludes.join("|"),
      excludes_id: (idDetail?.excludes ?? []).join("|"),
      faq_json: serializeFaq(faq),
    };
  }

  return seeds;
}
