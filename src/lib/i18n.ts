import en from "../../messages/en.json";
import ar from "../../messages/ar.json";

export type Locale = "en" | "ar";

const dicts: Record<Locale, Record<string, any>> = { en, ar };

/** t("shop.title") with {placeholder} interpolation. Falls back to the key itself. */
export function useT(locale: Locale) {
  return (path: string, vars?: Record<string, string | number>): string => {
    const value = path.split(".").reduce<any>((acc, part) => acc?.[part], dicts[locale]);
    if (typeof value !== "string") return path;
    return vars ? value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : value;
  };
}

export const dir = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** Whole dinars drop the millimes ("89 DT"); Arabic swaps the unit, keeps Western digits. */
export function formatPrice(millimes: number, locale: Locale): string {
  const dinars = millimes / 1000;
  const amount = millimes % 1000 === 0 ? String(dinars) : dinars.toFixed(3);
  return `${amount} ${locale === "ar" ? "د.ت" : "DT"}`;
}

export const localized = <T extends Record<string, any>>(row: T, field: string, locale: Locale) =>
  (locale === "ar" ? row[`${field}_ar`] : row[`${field}_en`]) ?? row[`${field}_en`];
