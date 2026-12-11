import { Link } from "@tanstack/react-router";
import { ArrowRight, CircleCheck, OctagonAlert, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useHousehold, useLabels } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import { NativeSelect, Note, PageHeader, Panel, StatCard } from "@/components/planner/bits";
import { NumberField } from "@/components/planner/number-field";
import { loadStatus, runningUnits, totalSimultaneousLoadW, validate } from "@/lib/energy";

export function LoadPage() {
  const { state, actions } = useHousehold();
  const { t, fmt } = useI18n();
  const { applianceName } = useLabels();
  const totalLoad = totalSimultaneousLoadW(state.appliances, state.loadSelection);
  const selected = state.appliances.filter((appliance) => runningUnits(appliance, state.loadSelection) > 0);
  const threshold = state.threshold !== null && state.threshold > 0 ? state.threshold : null;
  const status = threshold === null ? null : loadStatus(totalLoad, threshold);

  const statusLabel = status
    ? status.state === "below" ? t("statusBelow") : status.state === "approaching" ? t("statusApproaching") : t("statusExceeded")
    : null;
  const statusMessage = status && threshold !== null
    ? status.state === "below"
      ? t("msgBelow", { load: fmt.watts(totalLoad), threshold: fmt.watts(threshold), margin: fmt.watts(status.marginW) })
      : status.state === "approaching"
        ? t("msgApproaching", { load: fmt.watts(totalLoad), threshold: fmt.watts(threshold), pct: fmt.percent(status.ratio), margin: fmt.watts(status.marginW) })
        : t("msgExceeded", { load: fmt.watts(totalLoad), threshold: fmt.watts(threshold), over: fmt.watts(status.overW) })
    : null;
  const statusTone = status?.state === "exceeded" ? "border-destructive border-l-4 bg-warning-soft text-foreground" : status?.state === "approaching" ? "border-caution border-l-4 bg-caution-soft text-foreground" : "border-border bg-card text-foreground";
  const progressTone = status?.state === "exceeded" ? "bg-destructive" : status?.state === "approaching" ? "bg-caution" : "bg-primary";
  const StatusIcon = status?.state === "exceeded" ? OctagonAlert : status?.state === "approaching" ? TriangleAlert : CircleCheck;
  const iconTone = status?.state === "exceeded" ? "text-destructive" : status?.state === "approaching" ? "text-caution" : "text-muted-foreground";

  return (
    <div className="space-y-6">
      <PageHeader title={t("navLoad")} intro={t("loadIntro")} />

      {state.appliances.length === 0 ? (
        <Panel>
          <div className="py-5 text-center">
            <p className="text-sm text-muted-foreground">{t("needAppliances")}</p>
            <Button asChild className="mt-4"><Link to="/">{t("goCalculator")}<ArrowRight aria-hidden="true" /></Link></Button>
          </div>
        </Panel>
      ) : (
        <>
          <Panel title={t("loadSelect")}>
            <ul className="divide-y divide-border border-y border-border">
              {state.appliances.map((appliance) => {
                const name = applianceName(appliance);
                const units = runningUnits(appliance, state.loadSelection);
                return (
                  <li key={appliance.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,15rem)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="break-words font-medium">{name}</p>
                      <p className="text-xs text-muted-foreground">{t("installed", { n: fmt.number(appliance.quantity) })} · {t("colPower")}: {fmt.number(appliance.watts)}</p>
                    </div>
                    <label className="min-w-0">
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">{t("simUnitsFor", { name })}</span>
                      <NativeSelect
                        aria-label={t("simUnitsFor", { name })}
                        value={units}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          actions.setRunning(appliance.id, next === 0 ? null : next);
                        }}
                      >
                        <option value={0}>0</option>
                        {Array.from({ length: appliance.quantity }, (_, index) => index + 1).map((count) => (
                          <option key={count} value={count}>{fmt.number(count)}</option>
                        ))}
                      </NativeSelect>
                    </label>
                    <div className="text-sm sm:text-right">
                      <p className="text-xs text-muted-foreground">{t("indivLoad")}</p>
                      <p className="font-semibold tabular-nums">{fmt.watts(units * appliance.watts)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NumberField
                id="load-threshold"
                label={t("threshold")}
                value={state.threshold}
                validate={validate.threshold}
                onCommit={actions.setThreshold}
                allowEmpty
                hint={t("thresholdHelp")}
              />
              {state.isDemo && state.threshold !== null && (
                <Note className="self-end rounded-md bg-caution-soft px-3 py-3 text-caution-foreground">
                  {t("thresholdDemoNote", { w: fmt.watts(state.threshold) })}
                </Note>
              )}
            </div>
          </Panel>

          {!selected.length ? (
            <Panel><p className="py-3 text-center text-sm text-muted-foreground">{t("noneSelected")}</p></Panel>
          ) : threshold === null || status === null ? (
            <Panel><p className="py-3 text-center text-sm text-muted-foreground">{t("noThreshold")}</p></Panel>
          ) : (
            <section aria-live="polite" className={`rounded-lg border p-4 sm:p-5 ${statusTone}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold"><StatusIcon className={`size-5 shrink-0 ${iconTone}`} aria-hidden="true" />{statusLabel}</h2>
                <span className="text-sm font-semibold tabular-nums">{t("usedOfThreshold", { pct: fmt.percent(status.ratio) })}</span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-sm bg-secondary" aria-hidden="true">
                <div className={`h-full rounded-sm ${progressTone}`} style={{ width: `${Math.min(status.ratio, 1) * 100}%` }} />
              </div>
              <p className="mt-3 text-sm">{statusMessage}</p>
            </section>
          )}

          <section aria-label={t("totalLoad")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("totalLoad")} value={fmt.watts(totalLoad)} tone={status?.state === "exceeded" ? "warning" : status?.state === "approaching" ? "caution" : "default"} />
            <StatCard label={`${t("totalLoad")} (kW)`} value={fmt.kw(totalLoad)} />
            <StatCard label={t("threshold")} value={threshold === null ? "—" : fmt.watts(threshold)} hint={threshold === null ? t("noThreshold") : undefined} />
            <StatCard
              label={status?.state === "exceeded" ? t("overLabel") : t("marginLabel")}
              value={status === null ? "—" : fmt.watts(status.state === "exceeded" ? status.overW : status.marginW)}
            />
          </section>
        </>
      )}

      <Panel title={t("safetyTitle")}>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("safetyBody")}</p>
      </Panel>
    </div>
  );
}