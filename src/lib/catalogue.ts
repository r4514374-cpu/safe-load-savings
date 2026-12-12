import type { SupplyType } from "./energy";

export const BUILT_IN_CATEGORIES = [
  "cooling",
  "comfort",
  "lighting",
  "kitchen",
  "home",
  "water",
  "electronics",
] as const;

export type BuiltInCategory = (typeof BUILT_IN_CATEGORIES)[number];

export const isBuiltInCategory = (id: string): id is BuiltInCategory =>
  (BUILT_IN_CATEGORIES as readonly string[]).includes(id);

export interface Preset {
  id: PresetId;
  categoryId: BuiltInCategory;
  watts: number;
  volts: number;
  supply: SupplyType;
  hours: number;
}

export type PresetId =
  | "ac"
  | "ceilingFan"
  | "bldcFan"
  | "airCooler"
  | "ledBulb"
  | "tubeLight"
  | "mixer"
  | "microwave"
  | "induction"
  | "kettle"
  | "riceCooker"
  | "fridge"
  | "washer"
  | "tv"
  | "iron"
  | "purifier"
  | "geyser"
  | "pump"
  | "laptop"
  | "desktop"
  | "router"
  | "setTopBox"
  | "inverter"
  | "evCharger"
  | "dishwasher"
  | "hairDryer"
  | "roomHeater"
  | "chimney"
  | "solarPump";

const p = (
  id: PresetId,
  categoryId: BuiltInCategory,
  watts: number,
  hours: number,
  volts = 230,
  supply: SupplyType = "AC",
): Preset => ({ id, categoryId, watts, volts, supply, hours });

/** Illustrative starting values only. Users edit their own copy after adding. */
export const PRESETS: readonly Preset[] = [
  p("ac", "cooling", 1500, 5),
  p("ceilingFan", "cooling", 75, 8),
  p("bldcFan", "cooling", 32, 8),
  p("airCooler", "cooling", 180, 6),
  p("ledBulb", "lighting", 9, 6),
  p("tubeLight", "lighting", 20, 6),
  p("mixer", "kitchen", 750, 0.5),
  p("microwave", "kitchen", 1200, 0.5),
  p("induction", "kitchen", 1800, 1),
  p("kettle", "kitchen", 1500, 0.25),
  p("riceCooker", "kitchen", 700, 1),
  p("fridge", "home", 150, 10),
  p("washer", "home", 500, 1),
  p("tv", "home", 100, 4),
  p("iron", "home", 1000, 0.5),
  p("purifier", "home", 30, 3, 24, "DC"),
  p("geyser", "water", 2000, 1),
  p("pump", "water", 750, 1),
  p("laptop", "electronics", 65, 6, 19, "DC"),
  p("desktop", "electronics", 200, 6),
  p("router", "electronics", 10, 24, 12, "DC"),
  p("setTopBox", "electronics", 15, 4, 12, "DC"),
  p("inverter", "comfort", 120, 4),
  p("evCharger", "electronics", 3300, 2),
  p("dishwasher", "kitchen", 1200, 1),
  p("hairDryer", "comfort", 1000, 0.25),
  p("roomHeater", "comfort", 2000, 3),
  p("chimney", "kitchen", 150, 1),
  p("solarPump", "water", 750, 4),
];

export const findPreset = (id: string | null): Preset | undefined =>
  id === null ? undefined : PRESETS.find((preset) => preset.id === id);
