import { getCharacters } from "@/lib/sheets/characters";

export async function GET() {
  const characters = await getCharacters();
  return Response.json({ ok: true, count: characters.length, characters });
}