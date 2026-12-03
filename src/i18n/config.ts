export const locales = ["mn", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "mn";
export const LOCALE_COOKIE = "nc_lang";

export const themes = ["light", "dark", "system"] as const;
export type Theme = (typeof themes)[number];
export const THEME_COOKIE = "nc_theme";

export const isLocale = (v: unknown): v is Locale => locales.includes(v as Locale);
export const isTheme = (v: unknown): v is Theme => themes.includes(v as Theme);
