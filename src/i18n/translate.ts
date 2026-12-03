import type { Locale } from "./config";
import { en } from "./en";

export type Vars = Record<string, string | number>;
export type T = (key: string, vars?: Vars) => string;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

/**
 * Түлхүүр нь монгол эх бичвэр. en толь бичигт орчуулга байхгүй бол монголоор нь харуулна.
 * Хувьсагч: t("{n} өрөө", { n: 3 })
 */
export function createT(locale: Locale): T {
  if (locale === "mn") return (key, vars) => fill(key, vars);
  return (key, vars) => {
    const hit = en[key];
    if (hit === undefined && process.env.NODE_ENV !== "production") missing(key);
    return fill(hit ?? key, vars);
  };
}

const seen = new Set<string>();
function missing(key: string) {
  if (seen.has(key)) return;
  seen.add(key);
  console.warn(`[i18n] missing en: ${JSON.stringify(key)}`);
}
