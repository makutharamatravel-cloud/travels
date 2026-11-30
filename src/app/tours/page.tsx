import { redirect } from "next/navigation";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function ToursAliasPage({ searchParams }: Props) {
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v) params.set(k, v);
  }
  const q = params.toString();
  redirect(q ? `/journeys?${q}` : "/journeys");
}