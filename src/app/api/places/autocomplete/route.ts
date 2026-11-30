const JAKARTA = { lon: 106.8456, lat: -6.2088 };

type GeoapifyResult = {
  place_id?: string;
  formatted?: string;
  name?: string;
};

function suggestionLabel(place: GeoapifyResult): string {
  const name = place.name?.trim();
  const formatted = place.formatted?.trim();
  if (name && formatted && !formatted.toLowerCase().includes(name.toLowerCase())) {
    return `${name}, ${formatted}`;
  }
  return formatted || name || "";
}

export async function GET(request: Request) {
  const key = process.env.GEOAPIFY_API_KEY?.trim();
  if (!key) {
    return Response.json({ ok: false, suggestions: [] }, { status: 503 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3 || q.length > 120) {
    return Response.json({ ok: true, suggestions: [] });
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
  url.searchParams.set("text", q);
  url.searchParams.set("filter", "countrycode:id");
  url.searchParams.set("bias", `proximity:${JAKARTA.lon},${JAKARTA.lat}`);
  url.searchParams.set("limit", "6");
  url.searchParams.set("lang", "id");
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", key);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    return Response.json({ ok: false, suggestions: [] }, { status: 502 });
  }

  const data = (await res.json()) as { results?: GeoapifyResult[] };
  const suggestions = (data.results ?? [])
    .map((place, index) => {
      const label = suggestionLabel(place);
      if (!label) return null;
      return { id: place.place_id || `${index}-${label}`, label };
    })
    .filter((item): item is { id: string; label: string } => item !== null);

  return Response.json({ ok: true, suggestions });
}
