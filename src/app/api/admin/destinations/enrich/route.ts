import { isAdminAuthenticated } from "@/lib/admin/session";
import { enrichDestinationFromGoogle } from "@/lib/google/places-enrich";
import type { Locale } from "@/i18n/config";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      cityNameEn?: string;
      cityNameId?: string;
      introEn?: string;
      introId?: string;
      heroImage?: string;
    };

    const slug = (body.slug ?? "").trim();
    const cityNameEn = (body.cityNameEn ?? "").trim();
    if (!slug || !cityNameEn) {
      return Response.json({ ok: false, error: "slug dan cityNameEn wajib" }, { status: 400 });
    }

    const cityNameId = (body.cityNameId ?? cityNameEn).trim();

    const [en, id] = await Promise.all([
      enrichDestinationFromGoogle({
        slug,
        cityName: cityNameEn,
        intro: body.introEn,
        heroImage: body.heroImage,
        locale: "en" satisfies Locale,
      }),
      enrichDestinationFromGoogle({
        slug,
        cityName: cityNameId,
        intro: body.introId ?? body.introEn,
        heroImage: body.heroImage,
        locale: "id" satisfies Locale,
      }),
    ]);

    const warnings = [...new Set([...en.warnings, ...id.warnings])];

    return Response.json({
      ok: true,
      profileEn: en.profile,
      profileId: id.profile,
      warnings,
      googleUsed: en.googleUsed || id.googleUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengisi dari Google.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}