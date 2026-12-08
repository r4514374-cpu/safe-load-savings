import { Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHousehold, useLabels } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import { BarChart } from "@/components/planner/bar-chart";
import { PageHeader, Panel, StatCard } from "@/components/planner/bits";
import { TariffField } from "@/components/planner/tariff-field";
import { plannedHoursFor, savingsSummary } from "@/lib/energy";

export function SavingsPage() {
  const { state, actions } = useHousehold();
  const { t, fmt } = useI18n();
  const { applianceName } = useLabels();
  const summary = savingsSummary(state.appliances, state.planned, state.tariff);
  const hasPlan = Object.keys(state.planned).length > 0;

  function resetPlan() {
    actions.resetPlanned();
    toast.success(t("planReset"));
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("savTitle")} intro={t("savIntro")} />

      {state.appliances.length === 0 ? (
        <Panel>
          <div className="py-5 text-center">
            <p className="text-sm text-muted-foreground">{t("needAppliances")}</p>
            <Button asChild className="mt-4"><Link to="/">{t("goCalculator")}</Link></Button>
          </div>
        </Panel>
      ) : (
        <>
          <Panel title={t("savSliders")} action={hasPlan ? <Button variant="outline" onClick={resetPlan}><RotateCcw aria-hidden="true" />{t("resetPlan")}</Button> : null}>
            <ul className="divide-y divide-border border-y border-border">
              {state.appliances.map((appliance) => {
                const name = applianceName(appliance);
                const original = appliance.hours;
                const planned = plannedHoursFor(appliance, state.planned);
                const saved = Math.max(0, (appliance.quantity * appliance.watts * (original - planned) * 30) / 1000);
                return (
                  <li key={appliance.id} className="grid gap-3 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <label htmlFor={`planned-${appliance.id}`} className="min-w-0 font-medium">{name}</label>
                      <span className="text-sm font-semibold tabular-nums text-brand-strong">{t("rowSaves", { kwh: fmt.kwh(saved) })}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                      <span>{t("originalHours", { h: t("hoursPerDay", { h: fmt.number(original) }) })}</span>
                      <span className="text-right">{t("plannedValue", { h: t("hoursPerDay", { h: fmt.number(planned) }) })}</span>
                    </div>
                    <input
                      id={`planned-${appliance.id}`}
                      type="range"
                      min={0}
                      max={original}
                      step="0.25"
                      value={planned}
                      disabled={original === 0}
                      aria-label={t("plannedFor", { name })}
                      aria-valuetext={t("hoursPerDay", { h: fmt.number(planned) })}
                      onChange={(event) => actions.setPlanned(appliance.id, Number(event.target.value))}
                      className="h-6 w-full cursor-pointer accent-primary disabled:cursor-not-allowed"
                    />
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title={t("tariff")}>
            <TariffField idPrefix="savings" />
          </Panel>

          <section aria-label={t("unitsSaved")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("origConsumption")} value={fmt.kwh(summary.baselineKwh)} />
            <StatCard label={t("planConsumption")} value={fmt.kwh(summary.plannedKwh)} />
            <StatCard label={t("unitsSaved")} value={fmt.kwh(summary.savedKwh)} tone="brand" />
            <StatCard
              label={t("moneySaved")}
              value={summary.savedCost === null ? "—" : fmt.currency(summary.savedCost)}
              hint={summary.savedCost === null ? t("enterTariff") : undefined}
            />
          </section>

          <Panel title={t("compareTitle")}>
            <BarChart
              summary={t("compareSummary", { orig: fmt.kwh(summary.baselineKwh), plan: fmt.kwh(summary.plannedKwh) })}
              items={[
                { key: "original", label: t("original"), value: summary.baselineKwh, display: fmt.kwh(summary.baselineKwh), tone: "navy" },
                { key: "planned", label: t("planned"), value: summary.plannedKwh, display: fmt.kwh(summary.plannedKwh), tone: "brand" },
              ]}
            />
            <p className="mt-5 rounded-md bg-brand-soft px-3 py-3 text-sm font-medium text-brand-strong">
              {summary.savedCost === null
                ? t("savingStatementNoTariff", { kwh: fmt.kwh(summary.savedKwh) })
                : t("savingStatement", { kwh: fmt.kwh(summary.savedKwh), money: fmt.currency(summary.savedCost) })}
            </p>
            {summary.savedKwh === 0 && <p className="mt-3 text-xs text-muted-foreground">{t("noSaving")}</p>}
          </Panel>
        </>
      )}
    </div>
  );
}