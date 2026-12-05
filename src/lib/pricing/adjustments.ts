import "server-only";

import { findLocalCarRentalImage } from "@/lib/car-rental-images";
import { RENTAL_VEHICLES } from "@/lib/car-rental/catalog";
import {
  carDailyUsdKey,
  carDescEnKey,
  carDescIdKey,
  carImageKey,
} from "@/lib/pricing/car-settings-keys";
import { isTruthy } from "@/lib/sheets/rows";
import { getNumberSetting, getSetting } from "@/lib/sheets/settings";

export {
  carDailyUsdKey,
  carDescEnKey,
  carDescIdKey,
  carImageKey,
} from "@/lib/pricing/car-settings-keys";

export const VIP_UPGRADE_USD_KEY = "vip_upgrade_usd";
export const VIP_UPGRADE_ENABLED_KEY = "vip_upgrade_enabled";
export const DEFAULT_VIP_UPGRADE_USD = 40;

export type RentalCarAdminRow = {
  slug: string;
  name: string;
  usdPerDay: number;
  fallbackUsd: number;
  image: string;
  fallbackImage: string;
  descEn: string;
  descId: string;
};

export type PriceAdjustments = {
  /** When false, guests only book a shared car. */
  vipEnabled: boolean;
  vipUpgradeUsd: number;
  cars: RentalCarAdminRow[];
};

function resolveCarImageUrl(slug: string, fromSetting: string, fallback: string): string {
  const raw = fromSetting.trim();
  if (raw) {
    if (raw.startsWith("/")) return raw;
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  }
  const local = findLocalCarRentalImage(slug);
  if (local) return local.publicPath;
  return fallback;
}

export async function getPriceAdjustments(): Promise<PriceAdjustments> {
  const vipEnabled = isTruthy(await getSetting(VIP_UPGRADE_ENABLED_KEY, "true"));
  const vipUpgradeUsd = Math.max(
    0,
    await getNumberSetting(VIP_UPGRADE_USD_KEY, DEFAULT_VIP_UPGRADE_USD),
  );
  const cars = await Promise.all(
    RENTAL_VEHICLES.map(async (vehicle) => {
      const imageSetting = await getSetting(carImageKey(vehicle.slug), "");
      return {
        slug: vehicle.slug,
        name: vehicle.name,
        fallbackUsd: vehicle.usdPerDay,
        usdPerDay: Math.max(0, await getNumberSetting(carDailyUsdKey(vehicle.slug), vehicle.usdPerDay)),
        fallbackImage: vehicle.image,
        image: resolveCarImageUrl(vehicle.slug, imageSetting, vehicle.image),
        descEn: (await getSetting(carDescEnKey(vehicle.slug), "")).trim(),
        descId: (await getSetting(carDescIdKey(vehicle.slug), "")).trim(),
      };
    }),
  );
  return { vipEnabled, vipUpgradeUsd, cars };
}
