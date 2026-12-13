import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useHousehold } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import {
  slabChargeBreakdown,
  totalMonthlyKwh,
  validate,
} from "@/lib/energy";
import { DEMO_TARIFF, isSampleSlabs } from "@/lib/household-state";

import { Note } from "./bits";
import { NumberField } from "./number-field";

/** Shared flat/progressive tariff controls for the calculator and savings planner. */
export function TariffField({ idPrefix }: { idPrefix: string }) {
  const { state, actions } = useHousehold();
  const { t, fmt } = useI18n();
  const totalPeriod = totalMonthlyKwh(state.appliances, state.billingDays);
  const breakdown = state.tariffMode === "slab"
    ? slabChargeBreakdown(totalPeriod, state.slabs)
    : null;

  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1 block text-xs font-medium text-muted-foreground">
          {t("tariffModeLabel")}
        </span>
        <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1" role="group" aria-label={t("tariffModeLabel")}>
          <Button
            type="button"
            variant={state.tariffMode === "flat" ? "default" : "ghost"}
            className="h-9 px-2"
            aria-pressed={state.tariffMode === "flat"}
            onClick={() => actions.setTariffMode("flat")}
          >
            {t("flatRate")}
          </Button>
          <Button
            type="button"
            variant={state.tariffMode === "slab" ? "default" : "ghost"}
            className="h-9 px-2"
            aria-pressed={state.tariffMode === "slab"}
            onClick={() => actions.setTariffMode("slab")}
          >
            {t("slabRate")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {state.tariffMode === "flat" && (
          <NumberField
            id={`${idPrefix}-tariff`}
            label={t("tariff")}
            value={state.tariff}
            validate={validate.tariff}
            onCommit={actions.setTariff}
            allowEmpty
            hint={`${t("tariffHelp")} ${t("unitNote")}`}
          />
        )}
        <NumberField
          id={`${idPrefix}-billing-days`}
          label={t("billingDays")}
          value={state.billingDays}
          validate={validate.billingDays}
          onCommit={(days) => {
            if (days !== null) actions.setBillingDays(days);
          }}
        />
      </div>

      {state.tariffMode === "flat" && state.isDemo && state.tariff === DEMO_TARIFF && (
        <Note className="rounded-md bg-caution-soft px-3 py-2 text-caution-foreground">
          {t("tariffDemoNote", { rate: fmt.currency(DEMO_TARIFF) })}
        </Note>
      )}

      {state.tariffMode === "slab" && (
        <div className="space-y-3">
          <Note>{t("slabHelp")} {t("unitNote")}</Note>
          {isSampleSlabs(state.slabs) && (
            <Note className="rounded-md bg-caution-soft px-3 py-2 text-caution-foreground">
              {t("slabSampleNote")}
            </Note>
          )}
          <ol className="divide-y divide-border border-y border-border">
            {state.slabs.map((slab, index) => {
              const previousLimit = index === 0 ? 0 : (state.slabs[index - 1]?.upTo ?? 0);
              const from = slab.upTo === null ? previousLimit : index === 0 ? 0 : previousLimit + 1;
              const nextLimit = state.slabs[index + 1]?.upTo ?? null;
              return (
                <li key={slab.id} className="py-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    {slab.upTo === null
                      ? t("slabRangeOpen", { from: fmt.number(from) })
                      : t("slabRangeLimited", { from: fmt.number(from), to: fmt.number(slab.upTo) })}
                  </p>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-start gap-2">
                    {slab.upTo === null ? (
                      <div>
                        <span className="mb-1 block text-xs font-medium text-muted-foreground">{t("slabUpTo")}</span>
                        <p className="flex h-11 items-center rounded-md border border-border bg-secondary px-3 text-sm text-muted-foreground sm:h-10">
                          {t("slabUnlimited")}
                        </p>
                      </div>
                    ) : (
                      <NumberField
                        id={`${idPrefix}-slab-limit-${slab.id}`}
                        label={t("slabUpTo")}
                        value={slab.upTo}
                        validate={(text) => validate.slabLimit(text, previousLimit, nextLimit)}
                        errorVars={nextLimit === null
                          ? { min: fmt.number(previousLimit) }
                          : { min: fmt.number(previousLimit), max: fmt.number(nextLimit) }}
                        onCommit={(value) => {
                          if (value !== null) actions.updateSlab(slab.id, { upTo: value });
                        }}
                      />
                    )}
                    <NumberField
                      id={`${idPrefix}-slab-rate-${slab.id}`}
                      label={t("slabRatePerUnit")}
                      value={slab.rate}
                      validate={validate.tariff}
                      onCommit={(value) => {
                        if (value !== null) actions.updateSlab(slab.id, { rate: value });
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="mt-5 size-11 sm:size-10"
                      aria-label={t("removeSlab", { n: index + 1 })}
                      title={t("removeSlab", { n: index + 1 })}
                      disabled={state.slabs.length <= 1}
                      onClick={() => actions.removeSlab(slab.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button type="button" variant="outline" className="w-full" onClick={actions.addSlab}>
            <Plus aria-hidden="true" />
            {t("slabAdd")}
          </Button>

          {totalPeriod > 0 && breakdown && (
            <section aria-labelledby={`${idPrefix}-slab-breakdown`}>
              <h3 id={`${idPrefix}-slab-breakdown`} className="text-sm font-semibold text-navy">
                {t("slabBreakdown")}
              </h3>
              <ul className="mt-2 divide-y divide-border border-y border-border">
                {breakdown.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div>
                      <p>{row.to === null
                        ? t("slabRangeOpen", { from: fmt.number(row.from) })
                        : t("slabRangeLimited", { from: fmt.number(row.from), to: fmt.number(row.to) })}</p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {fmt.kwh(row.units)} × {fmt.currency(row.rate)}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium tabular-nums">{fmt.currency(row.charge)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {breakdown === null && <Note className="text-destructive">{t("slabInvalid")}</Note>}
        </div>
      )}
    </div>
  );
}
