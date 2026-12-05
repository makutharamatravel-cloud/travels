import { revalidatePath, revalidateTag } from "next/cache";
import {
  SETTINGS_DEFAULT_KEY as CURRENCY_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY as CURRENCY_ENABLED_KEY,
  SETTINGS_ORDER_KEY as CURRENCY_ORDER_KEY,
} from "@/lib/currency/currency-config-settings";
import {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
} from "@/lib/i18n/language-config-settings";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { HERO_VIDEO_SETTINGS_KEY } from "@/lib/hero/hero-video-settings";
import { upsertSetting } from "@/lib/sheets/sheet-crud";

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { settings?: Record<string, string> };
  const entries = Object.entries(body.settings ?? {});
  if (entries.length === 0) {
    return Response.json({ ok: false, error: "No settings" }, { status: 400 });
  }
  for (const [key, value] of entries) {
    if (!key.trim()) continue;
    await upsertSetting(key.trim(), String(value ?? ""));
  }
  const languageKeys = new Set([SETTINGS_ENABLED_KEY, SETTINGS_ORDER_KEY, SETTINGS_DEFAULT_KEY, "locales_enabled", "locales_order", "locale_default"]);
  if (entries.some(([key]) => languageKeys.has(key.trim().toLowerCase()))) {
    revalidateTag("language-config", "max");
    revalidatePath("/", "layout");
  }
  const currencyKeys = new Set([
    CURRENCY_ENABLED_KEY,
    CURRENCY_ORDER_KEY,
    CURRENCY_DEFAULT_KEY,
    "usd_to_idr_rate",
    "currency_fx_rates",
  ]);
  if (entries.some(([key]) => currencyKeys.has(key.trim().toLowerCase()))) {
    revalidateTag("currency-config", "max");
    revalidatePath("/", "layout");
  }
  if (entries.some(([key]) => key.trim().toLowerCase() === HERO_VIDEO_SETTINGS_KEY)) {
    revalidatePath("/", "layout");
    revalidatePath("/", "page");
  }
  const pricingKey = (key: string) => {
    const name = key.trim().toLowerCase();
    return (
      name === "vip_upgrade_usd" ||
      name === "vip_upgrade_enabled" ||
      name.startsWith("car_")
    );
  };
  if (entries.some(([key]) => pricingKey(key))) {
    revalidatePath("/car-rental");
    revalidatePath("/journeys", "layout");
    revalidatePath("/booking/detail");
  }
  return Response.json({ ok: true });
}