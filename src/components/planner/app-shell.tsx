import { Link } from "@tanstack/react-router";
import { Calculator, Gauge, Globe, Moon, PiggyBank, Play, Sun, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHousehold } from "@/hooks/use-household";
import { LANGUAGES, useI18n, type Lang } from "@/i18n";

import { ConfirmDialog } from "./modal";
import { ATTRIBUTION } from "./print-report";

const TAGLINE = "Local-first Indian household electricity planning tool";

const NAV = [
  { to: "/", key: "navCalculator", icon: Calculator },
  { to: "/load", key: "navLoad", icon: Gauge },
  { to: "/savings", key: "navSavings", icon: PiggyBank },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { state, ready, hasPersonalData, actions } = useHousehold();
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let preferred = window.matchMedia("(prefers-color-scheme: dark)").matches;
    try {
      const saved = window.localStorage.getItem("power-planner:theme");
      if (saved === "dark" || saved === "light") preferred = saved === "dark";
    } catch { /* Use the device preference when storage is unavailable. */ }
    setDark(preferred);
    document.documentElement.classList.toggle("dark", preferred);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { window.localStorage.setItem("power-planner:theme", next ? "dark" : "light"); }
    catch { /* The switch still works for this visit. */ }
  }

  function loadDemo() {
    actions.loadDemo();
    toast.success(t("demoLoaded"));
  }

  function clearAll() {
    actions.clearAll();
    toast.success(t("clearDone"));
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="print:hidden sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
      >
        {t("skip")}
      </a>

      <header className="print:hidden bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3">
            <Link to="/" className="flex min-w-0 items-center gap-3 rounded-md">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-navy-foreground/10">
                <Zap className="size-5 text-navy-foreground" aria-hidden="true" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-lg font-semibold">{t("appName")}</span>
                <span className="block text-xs font-medium uppercase tracking-wider text-navy-muted">
                  {t("appTagline")}
                </span>
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground sm:size-10"
                aria-label={t(dark ? "lightMode" : "darkMode")}
                title={t(dark ? "lightMode" : "darkMode")}
                onClick={toggleTheme}
              >
                {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              </Button>
              <label className="relative flex items-center">
                <span className="sr-only">{t("language")}</span>
                <Globe
                  className="pointer-events-none absolute left-2.5 size-4 text-navy-muted"
                  aria-hidden="true"
                />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Lang)}
                  className="h-11 rounded-md border border-navy-muted/40 bg-navy pl-8 pr-2 text-sm font-medium text-navy-foreground sm:h-10"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} lang={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="secondary"
                className="h-11 sm:h-10"
                onClick={() => (hasPersonalData ? setConfirmDemo(true) : loadDemo())}
              >
                <Play aria-hidden="true" />
                {t("tryDemo")}
              </Button>
            </div>
          </div>

          <nav aria-label={t("navLabel")} className="grid grid-cols-3 gap-1">
            {NAV.map(({ to, key, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true, includeSearch: false }}
                className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-t-lg px-1.5 py-2 text-center text-xs font-medium leading-tight text-navy-muted hover:bg-navy-foreground/10 hover:text-navy-foreground data-[status=active]:bg-background data-[status=active]:text-navy sm:flex-row sm:gap-2 sm:px-3 sm:text-sm"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{t(key)}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {ready && state.isDemo && (
        <div className="print:hidden border-b border-caution bg-caution-soft">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-sm text-caution-foreground">
              <span className="mr-2 inline-block rounded-sm border border-caution bg-card px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-foreground">
                {t("demoData")}
              </span>
              {t("demoBanner")}
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" className="h-11 sm:h-9" onClick={loadDemo}>
                {t("resetDemo")}
              </Button>
              <Button variant="outline" className="h-11 sm:h-9" onClick={clearAll}>
                {t("cleanHousehold")}
              </Button>
            </div>
          </div>
        </div>
      )}

      <main id="main" className="print:max-w-none print:p-0 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {ready ? (
          children
        ) : (
          <p aria-busy="true" className="py-16 text-center text-sm text-muted-foreground">
            {t("loading")}
          </p>
        )}
      </main>

      <footer className="print:hidden border-t border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <div className="text-center">
            <p className="text-sm font-medium italic text-foreground">{ATTRIBUTION}</p>
            <p className="mt-1 text-xs text-muted-foreground">{TAGLINE}</p>
          </div>
          <div className="mt-5 flex flex-col-reverse items-center gap-3 border-t border-border pt-4 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              className="h-11 border-destructive/40 text-destructive hover:bg-warning-soft hover:text-destructive sm:h-9"
              onClick={() => setConfirmClear(true)}
            >
              {t("clearData")}
            </Button>
            <p className="max-w-xl text-center text-xs text-muted-foreground sm:text-right">{t("footerNote")}</p>
          </div>
        </div>
      </footer>

      <ConfirmDialog
        open={confirmDemo}
        onOpenChange={setConfirmDemo}
        title={t("demoReplaceTitle")}
        body={t("demoReplaceBody")}
        confirmLabel={t("demoReplaceConfirm")}
        onConfirm={loadDemo}
      />
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("clearTitle")}
        body={t("clearBody")}
        confirmLabel={t("clearData")}
        destructive
        onConfirm={clearAll}
      />
    </div>
  );
}
