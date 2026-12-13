import { useHousehold, useLabels } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import {
  calculateEnergyCharge,
  dailyKwh,
  monthlyKwh,
  slabChargeBreakdown,
  totalDailyKwh,
  totalMonthlyKwh,
} from "@/lib/energy";

export const ATTRIBUTION = "Developed with Lovable by Kalari Lavanya";

/** Print-only bill estimate built from the current household. Hidden on screen. */
export function PrintReport() {
  const { state } = useHousehold();
  const { t, fmt, locale } = useI18n();
  const { categoryName, applianceName } = useLabels();
  const days = state.billingDays;
  const totalDaily = totalDailyKwh(state.appliances);
  const totalPeriod = totalMonthlyKwh(state.appliances, days);
  const cost = calculateEnergyCharge(totalPeriod, state.tariff, state.tariffMode, state.slabs);
  const slabRows = state.tariffMode === "slab" ? slabChargeBreakdown(totalPeriod, state.slabs) : null;
  const date = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { dateStyle: "long" }).format(new Date());
  const th = "border border-border px-1.5 py-1 text-left align-bottom font-semibold";
  const td = "border border-border px-1.5 py-1 align-top";
  const num = `${td} text-right tabular-nums whitespace-nowrap`;

  return (
    <article className="print-report hidden bg-card text-[11px] leading-snug text-foreground print:block">
      <header className="border-b-2 border-foreground pb-2">
        <p className="text-sm font-semibold">{t("appName")} – {t("appTagline")}</p>
        <h1 className="text-xl font-bold">{t("printTitle")}</h1>
        <p>{t("printDate", { date })}</p>
      </header>

      <h2 className="mt-4 mb-1 text-sm font-bold">{t("printInventory")}</h2>
      {state.appliances.length === 0 ? (
        <p>{t("printEmpty")}</p>
      ) : (
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[22%]" /><col className="w-[15%]" /><col className="w-[7%]" /><col className="w-[10%]" />
            <col className="w-[9%]" /><col className="w-[9%]" /><col className="w-[13%]" /><col className="w-[15%]" />
          </colgroup>
          <thead className="bg-muted">
            <tr>
              <th className={th}>{t("colAppliance")}</th>
              <th className={th}>{t("printCategory")}</th>
              <th className={th}>{t("colQty")}</th>
              <th className={th}>{t("colPower")}</th>
              <th className={th}>{t("colVoltage")} (V)</th>
              <th className={th}>{t("colHours")}</th>
              <th className={th}>{t("printDailyKwh")}</th>
              <th className={th}>{t("printPeriodKwh")} ({t("printPeriodValue", { days })})</th>
            </tr>
          </thead>
          <tbody>
            {state.appliances.map((a) => (
              <tr key={a.id} className="break-inside-avoid">
                <td className={`${td} break-words`}>{applianceName(a)}</td>
                <td className={`${td} break-words`}>{categoryName(a.categoryId)}</td>
                <td className={num}>{fmt.number(a.quantity)}</td>
                <td className={num}>{fmt.number(a.watts)}</td>
                <td className={num}>{fmt.number(a.volts)}</td>
                <td className={num}>{fmt.number(a.hours)}</td>
                <td className={num}>{fmt.number(Math.round(dailyKwh(a) * 100) / 100)}</td>
                <td className={num}>{fmt.number(Math.round(monthlyKwh(a, days) * 100) / 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-4 grid grid-cols-2 gap-6 break-inside-avoid">
        <section>
          <h2 className="mb-1 text-sm font-bold">{t("printAssumptions")}</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
            <dt>{t("printTariffMode")}</dt>
            <dd className="font-medium">{t(state.tariffMode === "flat" ? "flatRate" : "slabRate")}</dd>
            {state.tariffMode === "flat" && <>
              <dt>{t("printTariffLabel")}</dt>
              <dd className="font-medium">{state.tariff === null ? t("printNotEntered") : t("printTariffValue", { rate: fmt.currency(state.tariff) })}</dd>
            </>}
            <dt>{t("billingDays")}</dt>
            <dd className="font-medium">{t("printPeriodValue", { days })}</dd>
          </dl>
          <p className="mt-1">{t("unitNote")}</p>
        </section>
        <section>
          <h2 className="mb-1 text-sm font-bold">{t("printSummary")}</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
            <dt>{t("statDaily")}</dt><dd className="text-right font-medium tabular-nums">{fmt.kwh(totalDaily)}</dd>
            <dt>{t("printPeriodTotal")}</dt><dd className="text-right font-medium tabular-nums">{fmt.kwh(totalPeriod)}</dd>
            <dt>{t("statCost")}</dt><dd className="text-right font-bold tabular-nums">{cost === null ? t("printNotEntered") : fmt.currency(cost)}</dd>
            <dt>{t("statCount")}</dt><dd className="text-right font-medium tabular-nums">{fmt.number(state.appliances.length)}</dd>
          </dl>
        </section>
      </div>

      {slabRows && (
        <section className="mt-4 break-inside-avoid">
          <h2 className="mb-1 text-sm font-bold">{t("slabBreakdown")}</h2>
          <table className="w-full table-fixed border-collapse">
            <thead className="bg-muted"><tr>
              <th className={th}>{t("slabRangeLabel")}</th><th className={th}>{t("slabUnits")}</th>
              <th className={th}>{t("slabRatePerUnit")}</th><th className={th}>{t("slabCharge")}</th>
            </tr></thead>
            <tbody>{slabRows.map((row) => <tr key={row.id}>
              <td className={td}>{row.to === null
                ? t("slabRangeOpen", { from: fmt.number(row.from) })
                : t("slabRangeLimited", { from: fmt.number(row.from), to: fmt.number(row.to) })}</td>
              <td className={num}>{fmt.kwh(row.units)}</td>
              <td className={num}>{fmt.currency(row.rate)}</td>
              <td className={num}>{fmt.currency(row.charge)}</td>
            </tr>)}</tbody>
          </table>
        </section>
      )}

      <footer className="mt-5 border-t border-border pt-2 break-inside-avoid">
        <p>{t("printDisclaimer")}</p>
        <p className="mt-2 text-center italic text-muted-foreground">{ATTRIBUTION}</p>
      </footer>
    </article>
  );
}
