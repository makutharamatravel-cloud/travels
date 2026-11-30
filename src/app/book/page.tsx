import { redirect } from "next/navigation";
import { isBookableDate } from "@/lib/booking/lead-time";

export const instant = false;

type Props = {
  searchParams: Promise<{
    package?: string;
    date?: string;
    guests?: string;
    adults?: string;
    children?: string;
    transport?: string;
    time?: string;
  }>;
};

/** Old checkout links land on the tour page, where date and pickup time are chosen. */
export default async function BookPage({ searchParams }: Props) {
  const sp = await searchParams;
  const slug = sp.package?.trim();
  if (!slug) redirect("/journeys");

  const params = new URLSearchParams();
  if (sp.date && isBookableDate(sp.date)) params.set("date", sp.date);
  if (sp.guests) params.set("guests", sp.guests);
  if (sp.adults) params.set("adults", sp.adults);
  if (sp.children) params.set("children", sp.children);
  if (sp.transport === "vip") params.set("transport", "vip");
  if (sp.time) params.set("time", sp.time);
  const q = params.toString();
  redirect(`/journeys/${encodeURIComponent(slug)}${q ? `?${q}` : ""}#book`);
}
