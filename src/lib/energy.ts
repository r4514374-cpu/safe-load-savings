// Pure calculation and validation helpers shared by all three features.

export type SupplyType = "AC" | "DC";

export interface Appliance {
  id: string;
  /** Catalogue preset this entry was created from, if any. */
  presetId: string | null;
  /** Name typed by the user. Null means "show the translated preset name". */
  customName: string | null;
  categoryId: string;
  quantity: number;
  watts: number;
  volts: number;
  supply: SupplyType;
  hours: number;
}

type Usage = Pick<Appliance, "quantity" | "watts" | "hours">;

export const BILLING_DAYS = 30;
export const APPROACHING_RATIO = 0.8;

/** Quantity × Power (W) × Daily hours ÷ 1000. Voltage is never part of energy. */
export const dailyKwh = (a: Usage) => (a.quantity * a.watts * a.hours) / 1000;

export const monthlyKwh = (a: Usage, days = BILLING_DAYS) => dailyKwh(a) * days;

export const totalDailyKwh = (list: Usage[]) => list.reduce((sum, a) => sum + dailyKwh(a), 0);

export const totalMonthlyKwh = (list: Usage[], days = BILLING_DAYS) =>
  list.reduce((sum, a) => sum + monthlyKwh(a, days), 0);

export const energyCharge = (kwh: number, tariff: number) => kwh * tariff;

/** Units running together, never more than the installed quantity. */
export function runningUnits(a: Appliance, selection: Record<string, number>): number {
  const units = selection[a.id];
  return units === undefined ? 0 : Math.min(units, a.quantity);
}

export const simultaneousLoadW = (a: Pick<Appliance, "watts">, units: number) => units * a.watts;

export const totalSimultaneousLoadW = (list: Appliance[], selection: Record<string, number>) =>
  list.reduce((sum, a) => sum + simultaneousLoadW(a, runningUnits(a, selection)), 0);

export type LoadState = "below" | "approaching" | "exceeded";

export function loadStatus(totalW: number, thresholdW: number) {
  const ratio = totalW / thresholdW;
  const state: LoadState =
    totalW > thresholdW ? "exceeded" : ratio >= APPROACHING_RATIO ? "approaching" : "below";
  return {
    state,
    ratio,
    marginW: Math.max(0, thresholdW - totalW),
    overW: Math.max(0, totalW - thresholdW),
  };
}

/** Planned hours for an appliance: between zero and its original hours. */
export function plannedHoursFor(a: Appliance, planned: Record<string, number>): number {
  const p = planned[a.id];
  return p === undefined ? a.hours : Math.min(Math.max(p, 0), a.hours);
}

export function savingsSummary(
  list: Appliance[],
  planned: Record<string, number>,
  tariff: number | null,
  days = BILLING_DAYS,
) {
  const baselineKwh = totalMonthlyKwh(list, days);
  const plannedKwh = totalMonthlyKwh(
    list.map((a) => ({ ...a, hours: plannedHoursFor(a, planned) })),
    days,
  );
  const savedKwh = baselineKwh - plannedKwh;
  return {
    baselineKwh,
    plannedKwh,
    savedKwh,
    baselineCost: tariff === null ? null : energyCharge(baselineKwh, tariff),
    plannedCost: tariff === null ? null : energyCharge(plannedKwh, tariff),
    savedCost: tariff === null ? null : energyCharge(savedKwh, tariff),
  };
}

// ---------- validation ----------

export type ErrorKey =
  | "errNumber"
  | "errQuantity"
  | "errPower"
  | "errVoltage"
  | "errHours"
  | "errPlanned"
  | "errBillingDays"
  | "errTariff"
  | "errThreshold"
  | "errSimQty";

export type Parsed = { ok: true; value: number } | { ok: false; error: ErrorKey };

/** Strict decimal parser: rejects anything that is not a plain number. */
export function parseDecimal(text: string): number | null {
  const s = text.trim();
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function check(text: string, rule: (n: number) => boolean, error: ErrorKey): Parsed {
  const n = parseDecimal(text);
  if (n === null) return { ok: false, error: "errNumber" };
  return rule(n) ? { ok: true, value: n } : { ok: false, error };
}

export const validate = {
  quantity: (t: string) => check(t, (n) => Number.isInteger(n) && n >= 1, "errQuantity"),
  power: (t: string) => check(t, (n) => n > 0, "errPower"),
  voltage: (t: string) => check(t, (n) => n > 0, "errVoltage"),
  hours: (t: string) => check(t, (n) => n >= 0 && n <= 24, "errHours"),
  plannedHours: (t: string, original: number) => check(t, (n) => n >= 0 && n <= original, "errPlanned"),
  billingDays: (t: string) => check(t, (n) => Number.isSafeInteger(n) && n >= 1, "errBillingDays"),
  tariff: (t: string) => check(t, (n) => n >= 0, "errTariff"),
  threshold: (t: string) => check(t, (n) => n > 0, "errThreshold"),
  simultaneous: (t: string, installed: number) =>
    check(t, (n) => Number.isInteger(n) && n >= 1 && n <= installed, "errSimQty"),
};
