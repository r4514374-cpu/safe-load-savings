import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { en, type Dict, type MsgKey } from "./en";
import { hi } from "./hi";
import { kn } from "./kn";
import { ta } from "./ta";
import { te } from "./te";
import { mr } from "./mr";
import { or } from "./or";
import { ml } from "./ml";
import { gu } from "./gu";

export type { MsgKey } from "./en";

export const LANGUAGES = [
  { code: "en", locale: "en-IN", label: "English" },
  { code: "hi", locale: "hi-IN", label: "हिन्दी" },
  { code: "te", locale: "te-IN", label: "తెలుగు" },
  { code: "ta", locale: "ta-IN", label: "தமிழ்" },
  { code: "kn", locale: "kn-IN", label: "ಕನ್ನಡ" },
  { code: "mr", locale: "mr-IN", label: "मराठी" },
  { code: "or", locale: "or-IN", label: "ଓଡ଼ିଆ" },
  { code: "ml", locale: "ml-IN", label: "മലയാളം" },
  { code: "gu", locale: "gu-IN", label: "ગુજરાતી" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

const DICTS: Record<Lang, Dict> = { en, hi, te, ta, kn, mr, or, ml, gu };
const LANG_KEY = "power-planner:language";

const isLang = (v: unknown): v is Lang => LANGUAGES.some((l) => l.code === v);

type Vars = Record<string, string | number>;

function makeFormatters(locale: string) {
  // latn keeps digits readable next to the technical units in every language.
  const nu = `${locale}-u-nu-latn`;
  const fixed2 = new Intl.NumberFormat(nu, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plain = new Intl.NumberFormat(nu, { maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat(nu, { maximumFractionDigits: 0 });
  const one = new Intl.NumberFormat(nu, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const money = new Intl.NumberFormat(nu, {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return {
    number: (n: number) => plain.format(n),
    percent: (ratio: number) => whole.format(ratio * 100),
    share: (pct: number) => one.format(pct),
    kwh: (n: number) => `${fixed2.format(n)} kWh`,
    watts: (n: number) => `${plain.format(n)} W`,
    kw: (n: number) => `${fixed2.format(n / 1000)} kW`,
    volts: (n: number) => `${plain.format(n)} V`,
    currency: (n: number) => money.format(n),
  };
}

interface I18nValue {
  lang: Lang;
  locale: string;
  setLang: (lang: Lang) => void;
  t: (key: MsgKey, vars?: Vars) => string;
  fmt: ReturnType<typeof makeFormatters>;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Read the saved language after hydration so the server and first client render agree.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (isLang(saved)) setLangState(saved);
    } catch {
      // Storage unavailable: stay on English.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // Storage unavailable: the choice lasts for this visit only.
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-IN";
    const dict = DICTS[lang];
    return {
      lang,
      locale,
      setLang,
      fmt: makeFormatters(locale),
      t: (key, vars) =>
        dict[key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? "")),
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
