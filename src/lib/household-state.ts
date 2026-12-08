import { findPreset, type PresetId } from "./catalogue";
import { BILLING_DAYS, type Appliance } from "./energy";

export interface CustomCategory {
  id: string;
  name: string;
}

export interface HouseholdState {
  appliances: Appliance[];
  customCategories: CustomCategory[];
  /** ₹ per kWh. Null until the user enters their own rate. */
  tariff: number | null;
  /** User-entered billing period; defaults to 30 days. */
  billingDays: number;
  /** Comparison threshold in watts. Null until the user enters one. */
  threshold: number | null;
  /** Appliance id -> units running at the same time. */
  loadSelection: Record<string, number>;
  /** Appliance id -> planned daily hours (only when different from the original). */
  planned: Record<string, number>;
  isDemo: boolean;
}

export const emptyState = (): HouseholdState => ({
  appliances: [],
  customCategories: [],
  tariff: null,
  billingDays: BILLING_DAYS,
  threshold: null,
  loadSelection: {},
  planned: {},
  isDemo: false,
});

export const DEMO_TARIFF = 8;
export const DEMO_THRESHOLD_W = 3000;

const DEMO_ROWS: {
  presetId: PresetId;
  quantity: number;
  watts: number;
  hours: number;
  running?: number;
  plannedHours?: number;
}[] = [
  { presetId: "ac", quantity: 1, watts: 1500, hours: 5, running: 1, plannedHours: 3 },
  { presetId: "ceilingFan", quantity: 3, watts: 75, hours: 8 },
  { presetId: "ledBulb", quantity: 4, watts: 9, hours: 6 },
  { presetId: "geyser", quantity: 1, watts: 2000, hours: 1, running: 1 },
  { presetId: "microwave", quantity: 1, watts: 1200, hours: 0.5, running: 1 },
];

/** The fixed demonstration household. Only inputs live here; results are always calculated. */
export function buildDemoState(makeId: () => string): HouseholdState {
  const state = emptyState();
  state.isDemo = true;
  state.tariff = DEMO_TARIFF;
  state.threshold = DEMO_THRESHOLD_W;
  for (const row of DEMO_ROWS) {
    const preset = findPreset(row.presetId);
    if (!preset) continue;
    const id = makeId();
    state.appliances.push({
      id,
      presetId: preset.id,
      customName: null,
      categoryId: preset.categoryId,
      quantity: row.quantity,
      watts: row.watts,
      volts: 230,
      supply: "AC",
      hours: row.hours,
    });
    if (row.running !== undefined) state.loadSelection[id] = row.running;
    if (row.plannedHours !== undefined) state.planned[id] = row.plannedHours;
  }
  return state;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

function numberMap(v: unknown, ids: Set<string>): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(v)) return out;
  for (const [k, n] of Object.entries(v)) if (ids.has(k) && isNum(n) && n >= 0) out[k] = n;
  return out;
}

/** Rebuilds saved data defensively so a damaged save can never crash the app. */
export function sanitizeState(raw: unknown): HouseholdState {
  const state = emptyState();
  if (!isObj(raw)) return state;
  if (Array.isArray(raw["customCategories"])) {
    for (const c of raw["customCategories"]) {
      if (isObj(c) && typeof c["id"] === "string" && typeof c["name"] === "string") {
        state.customCategories.push({ id: c["id"], name: c["name"] });
      }
    }
  }
  if (Array.isArray(raw["appliances"])) {
    for (const a of raw["appliances"]) {
      if (!isObj(a) || typeof a["id"] !== "string" || typeof a["categoryId"] !== "string") continue;
      const { quantity, watts, volts, hours } = a;
      if (!isNum(quantity) || !isNum(watts) || !isNum(volts) || !isNum(hours)) continue;
      state.appliances.push({
        id: a["id"],
        presetId: typeof a["presetId"] === "string" ? a["presetId"] : null,
        customName: typeof a["customName"] === "string" ? a["customName"] : null,
        categoryId: a["categoryId"],
        quantity,
        watts,
        volts,
        supply: a["supply"] === "DC" ? "DC" : "AC",
        hours,
      });
    }
  }
  const ids = new Set(state.appliances.map((a) => a.id));
  state.tariff = isNum(raw["tariff"]) ? raw["tariff"] : null;
  const billingDays = raw["billingDays"];
  state.billingDays = isNum(billingDays) && Number.isSafeInteger(billingDays) && billingDays >= 1
    ? billingDays
    : BILLING_DAYS;
  state.threshold = isNum(raw["threshold"]) ? raw["threshold"] : null;
  state.loadSelection = numberMap(raw["loadSelection"], ids);
  state.planned = numberMap(raw["planned"], ids);
  state.isDemo = raw["isDemo"] === true;
  return state;
}
