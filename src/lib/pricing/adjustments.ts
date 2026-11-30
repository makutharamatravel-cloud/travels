import "server-only";

import { RENTAL_VEHICLES } from "@/lib/car-rental/catalog";
import { getNumberSetting } from "@/lib/sheets/settings";

export const VIP_UPGRADE_USD_KEY = "vip_upgrade_usd";
export const CHILD_PRICE_PERCENT_KEY = "child_price_percent";
export const DEFAULT_VIP_UPGRADE_USD = 40;
export const DEFAULT_CHILD_PRICE_PERCENT = 100;

export function carDailyUsdKey(slug: string): string {
  return `car_${slug}_usd`;
}

export type PriceAdjustments = {
  vipUpgradeUsd: number;
  childPricePercent: number;
  cars: { slug: string; name: string; usdPerDay: number; fallbackUsd: number }[];
};

export async function getPriceAdjustments(): Promise<PriceAdjustments> {
  const vipUpgradeUsd = Math.max(
    0,
    await getNumberSetting(VIP_UPGRADE_USD_KEY, DEFAULT_VIP_UPGRADE_USD),
  );
  const childRaw = await getNumberSetting(CHILD_PRICE_PERCENT_KEY, DEFAULT_CHILD_PRICE_PERCENT);
  const childPricePercent = Math.min(100, Math.max(0, childRaw));
  const cars = await Promise.all(
    RENTAL_VEHICLES.map(async (vehicle) => ({
      slug: vehicle.slug,
      name: vehicle.name,
      fallbackUsd: vehicle.usdPerDay,
      usdPerDay: Math.max(0, await getNumberSetting(carDailyUsdKey(vehicle.slug), vehicle.usdPerDay)),
    })),
  );
  return { vipUpgradeUsd, childPricePercent, cars };
}

export function childUnit(adultUnit: number, childPricePercent: number): number {
  return adultUnit * (childPricePercent / 100);
}

/** Guest fares plus one VIP car fee when selected. Amounts are in the same currency as adultUnit. */
export function tourTotal(input: {
  adultUnit: number;
  adults: number;
  children: number;
  childPricePercent: number;
  vip: boolean;
  vipFee: number;
}): { guestTotal: number; vipFee: number; total: number } {
  const guests =
    input.adultUnit * input.adults + childUnit(input.adultUnit, input.childPricePercent) * input.children;
  const vipFee = input.vip ? input.vipFee : 0;
  return { guestTotal: guests, vipFee, total: guests + vipFee };
}
