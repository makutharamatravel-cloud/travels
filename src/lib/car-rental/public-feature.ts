import "server-only";

import { CAR_RENTAL_PUBLIC_KEY, parseCarRentalPublic } from "@/lib/pricing/car-settings-keys";
import { getSetting } from "@/lib/sheets/settings";

export async function isCarRentalPublic(): Promise<boolean> {
  const raw = await getSetting(CAR_RENTAL_PUBLIC_KEY, "true");
  return parseCarRentalPublic(raw);
}