import { describe, expect, it } from "vitest";

import {
  energyCharge,
  loadStatus,
  monthlyKwh,
  savingsSummary,
  totalMonthlyKwh,
  totalSimultaneousLoadW,
  validate,
} from "@/lib/energy";
import { buildDemoState, emptyState, sanitizeState } from "@/lib/household-state";

function demo() {
  let n = 0;
  return buildDemoState(() => `a${n++}`);
}

describe("demo household", () => {
  it("gives the expected monthly consumption per appliance", () => {
    const monthly = Object.fromEntries(
      demo().appliances.map((a) => [a.presetId, monthlyKwh(a)]),
    );
    expect(monthly["ac"]).toBeCloseTo(225, 6);
    expect(monthly["ceilingFan"]).toBeCloseTo(54, 6);
    expect(monthly["ledBulb"]).toBeCloseTo(6.48, 6);
    expect(monthly["geyser"]).toBeCloseTo(60, 6);
    expect(monthly["microwave"]).toBeCloseTo(18, 6);
  });

  it("totals 363.48 kWh and an energy charge of ₹2,907.84", () => {
    const state = demo();
    const total = totalMonthlyKwh(state.appliances);
    expect(total).toBeCloseTo(363.48, 6);
    expect(energyCharge(total, state.tariff ?? 0)).toBeCloseTo(2907.84, 6);
  });

  it("has a simultaneous load of 4,700 W, exceeding 3,000 W by 1,700 W", () => {
    const state = demo();
    const load = totalSimultaneousLoadW(state.appliances, state.loadSelection);
    expect(load).toBe(4700);
    const status = loadStatus(load, state.threshold ?? 0);
    expect(status.state).toBe("exceeded");
    expect(status.overW).toBe(1700);
  });

  it("saves 90 kWh and ₹720 a month by cutting the AC from 5 to 3 hours", () => {
    const state = demo();
    const s = savingsSummary(state.appliances, state.planned, state.tariff);
    expect(s.savedKwh).toBeCloseTo(90, 6);
    expect(s.savedCost).toBeCloseTo(720, 6);
  });
});

describe("billing period", () => {
  it("defaults new and older saved households to 30 days", () => {
    expect(emptyState().billingDays).toBe(30);
    expect(sanitizeState({}).billingDays).toBe(30);
  });

  it("applies a custom day count to monthly use and savings", () => {
    const state = demo();
    const summary = savingsSummary(state.appliances, state.planned, state.tariff, 31);
    expect(summary.baselineKwh).toBeCloseTo(375.596, 6);
    expect(summary.savedKwh).toBeCloseTo(93, 6);
    expect(summary.savedCost).toBeCloseTo(744, 6);
  });

  it("scales a 1-day period to one day's use and saving", () => {
    const state = demo();
    const summary = savingsSummary(state.appliances, state.planned, state.tariff, 1);
    expect(summary.savedKwh).toBeCloseTo(3, 6);
    expect(summary.savedCost).toBeCloseTo(24, 6);
  });

  it("rejects zero, negative and decimal billing days", () => {
    expect(validate.billingDays("1").ok).toBe(true);
    expect(validate.billingDays("-3").ok).toBe(false);
    expect(validate.billingDays("2.5").ok).toBe(false);
  });

  it("keeps a saved billing period after reload", () => {
    expect(sanitizeState({ billingDays: 31 }).billingDays).toBe(31);
  });
});

describe("load warning states", () => {
  it("is below under 80% of the threshold", () => {
    const s = loadStatus(2399, 3000);
    expect(s.state).toBe("below");
    expect(s.marginW).toBe(601);
  });
  it("is approaching from 80% up to the threshold", () => {
    expect(loadStatus(2400, 3000).state).toBe("approaching");
    expect(loadStatus(3000, 3000).state).toBe("approaching");
  });
  it("is exceeded above the threshold", () => {
    expect(loadStatus(3001, 3000).state).toBe("exceeded");
  });
});

describe("savings planner", () => {
  it("never plans more hours than the original", () => {
    const state = demo();
    const ac = state.appliances[0];
    if (!ac) throw new Error("demo has no appliances");
    const s = savingsSummary(state.appliances, { [ac.id]: 9 }, 8);
    expect(s.savedKwh).toBeCloseTo(0, 6);
  });
});

describe("input validation", () => {
  it("accepts decimals for hours and rejects values outside 0 to 24", () => {
    expect(validate.hours("0.5")).toEqual({ ok: true, value: 0.5 });
    expect(validate.hours("24.5")).toEqual({ ok: false, error: "errHours" });
    expect(validate.hours("-1")).toEqual({ ok: false, error: "errHours" });
  });
  it("requires a positive whole quantity", () => {
    expect(validate.quantity("2")).toEqual({ ok: true, value: 2 });
    expect(validate.quantity("1.5")).toEqual({ ok: false, error: "errQuantity" });
    expect(validate.quantity("0")).toEqual({ ok: false, error: "errQuantity" });
  });
  it("requires positive power, voltage and threshold, and a tariff of zero or more", () => {
    expect(validate.power("0")).toEqual({ ok: false, error: "errPower" });
    expect(validate.voltage("12")).toEqual({ ok: true, value: 12 });
    expect(validate.threshold("0")).toEqual({ ok: false, error: "errThreshold" });
    expect(validate.tariff("0")).toEqual({ ok: true, value: 0 });
    expect(validate.tariff("-2")).toEqual({ ok: false, error: "errTariff" });
  });
  it("accepts whole billing days and bounds planned hours by the original five-hour usage", () => {
    expect(validate.billingDays("30")).toEqual({ ok: true, value: 30 });
    expect(validate.billingDays("0")).toEqual({ ok: false, error: "errBillingDays" });
    expect(validate.billingDays("30.5")).toEqual({ ok: false, error: "errBillingDays" });
    expect(validate.plannedHours("3", 5)).toEqual({ ok: true, value: 3 });
    expect(validate.plannedHours("9", 5)).toEqual({ ok: false, error: "errPlanned" });
  });
  it("does not turn invalid text into zero", () => {
    expect(validate.power("abc")).toEqual({ ok: false, error: "errNumber" });
    expect(validate.power("")).toEqual({ ok: false, error: "errNumber" });
  });
  it("limits simultaneous units to the installed quantity", () => {
    expect(validate.simultaneous("3", 3)).toEqual({ ok: true, value: 3 });
    expect(validate.simultaneous("4", 3)).toEqual({ ok: false, error: "errSimQty" });
  });
});
