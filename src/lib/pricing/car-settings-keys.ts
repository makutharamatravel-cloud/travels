import { isSheetFlagOn } from "@/lib/sheets/sheet-flag";

export const CAR_RENTAL_PUBLIC_KEY = "car_rental_public";

/** When unset, car rental stays visible (existing sites keep current behaviour). */
export function parseCarRentalPublic(value: string): boolean {
  return isSheetFlagOn(value, true);
}

export function carDailyUsdKey(slug: string): string {
  return `car_${slug}_usd`;
}

export function carImageKey(slug: string): string {
  return `car_${slug}_image`;
}

export function carDescEnKey(slug: string): string {
  return `car_${slug}_desc_en`;
}

export function carDescIdKey(slug: string): string {
  return `car_${slug}_desc_id`;
}