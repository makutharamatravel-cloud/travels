export function formatViewAllCityTours(template: string, city: string): string {
  return template.replaceAll("{city}", city);
}

export function journeysLocationHref(cityLabel: string): string {
  const q = new URLSearchParams({ location: cityLabel });
  return `/journeys?${q.toString()}`;
}