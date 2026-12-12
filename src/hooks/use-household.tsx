import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { BUILT_IN_CATEGORIES, findPreset, isBuiltInCategory } from "@/lib/catalogue";
import type { Appliance, TariffMode, TariffSlab } from "@/lib/energy";
import { canDeleteCategory } from "@/lib/category-rules";
import {
  buildDemoState,
  emptyState,
  sampleSlabs,
  sanitizeState,
  type HouseholdState,
} from "@/lib/household-state";
import { useI18n } from "@/i18n";

const STORAGE_KEY = "power-planner:household:v1";

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export type ApplianceInput = Omit<Appliance, "id">;

interface Actions {
  addAppliance: (input: ApplianceInput) => void;
  updateAppliance: (id: string, patch: Partial<ApplianceInput>) => void;
  deleteAppliance: (id: string) => void;
  addCategory: (name: string) => string;
  renameCategory: (id: string, name: string) => void;
  deleteCategory: (id: string) => void;
  setTariff: (tariff: number | null) => void;
  setTariffMode: (mode: TariffMode) => void;
  addSlab: () => void;
  updateSlab: (id: string, patch: Partial<Omit<TariffSlab, "id">>) => void;
  removeSlab: (id: string) => void;
  setBillingDays: (days: number) => void;
  setThreshold: (threshold: number | null) => void;
  /** units = null removes the appliance from the simultaneous selection. */
  setRunning: (id: string, units: number | null) => void;
  setPlanned: (id: string, hours: number) => void;
  resetPlanned: () => void;
  loadDemo: () => void;
  clearAll: () => void;
}

interface HouseholdValue {
  state: HouseholdState;
  /** False until saved data has been read from the browser. */
  ready: boolean;
  hasPersonalData: boolean;
  actions: Actions;
}

const HouseholdContext = createContext<HouseholdValue | null>(null);

const omit = (map: Record<string, number>, id: string) =>
  Object.fromEntries(Object.entries(map).filter(([key]) => key !== id));

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HouseholdState>(emptyState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState(sanitizeState(JSON.parse(raw)));
    } catch {
      // Unreadable save: start with an empty household.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: keep working for this visit.
    }
  }, [state, ready]);

  const actions = useMemo<Actions>(
    () => ({
      addAppliance: (input) =>
        setState((s) => ({ ...s, appliances: [...s.appliances, { ...input, id: newId() }] })),
      updateAppliance: (id, patch) =>
        setState((s) => {
          const appliances = s.appliances.map((a) => (a.id === id ? { ...a, ...patch } : a));
          const updated = appliances.find((a) => a.id === id);
          const running = s.loadSelection[id];
          const loadSelection =
            updated && running !== undefined && running > updated.quantity
              ? { ...s.loadSelection, [id]: updated.quantity }
              : s.loadSelection;
          return { ...s, appliances, loadSelection };
        }),
      deleteAppliance: (id) =>
        setState((s) => ({
          ...s,
          appliances: s.appliances.filter((a) => a.id !== id),
          loadSelection: omit(s.loadSelection, id),
          planned: omit(s.planned, id),
        })),
      addCategory: (name) => {
        const id = `custom-${newId()}`;
        setState((s) => ({ ...s, customCategories: [...s.customCategories, { id, name }] }));
        return id;
      },
      renameCategory: (id, name) =>
        setState((s) => ({
          ...s,
          customCategories: s.customCategories.map((c) => (c.id === id ? { ...c, name } : c)),
        })),
      deleteCategory: (id) =>
        setState((s) =>
          canDeleteCategory(id, s.appliances)
            ? { ...s, customCategories: s.customCategories.filter((c) => c.id !== id) }
            : s,
        ),
      setTariff: (tariff) => setState((s) => ({ ...s, tariff })),
      setTariffMode: (tariffMode) =>
        setState((s) => ({
          ...s,
          tariffMode,
          slabs: tariffMode === "slab" && s.slabs.length === 0 ? sampleSlabs(newId) : s.slabs,
        })),
      addSlab: () =>
        setState((s) => {
          const slabs = s.slabs.length > 0 ? [...s.slabs] : sampleSlabs(newId);
          const last = slabs.at(-1);
          if (!last) return s;
          const previousLimit = slabs.at(-2)?.upTo ?? 0;
          slabs[slabs.length - 1] = { ...last, upTo: previousLimit + 100 };
          return {
            ...s,
            tariffMode: "slab",
            slabs: [...slabs, { id: newId(), upTo: null, rate: last.rate }],
          };
        }),
      updateSlab: (id, patch) =>
        setState((s) => ({
          ...s,
          slabs: s.slabs.map((slab) => (slab.id === id ? { ...slab, ...patch } : slab)),
        })),
      removeSlab: (id) =>
        setState((s) => {
          if (s.slabs.length <= 1) return s;
          const slabs = s.slabs.filter((slab) => slab.id !== id);
          const last = slabs.at(-1);
          if (last) slabs[slabs.length - 1] = { ...last, upTo: null };
          return { ...s, slabs };
        }),
      setBillingDays: (billingDays) => setState((s) => ({ ...s, billingDays })),
      setThreshold: (threshold) => setState((s) => ({ ...s, threshold })),
      setRunning: (id, units) =>
        setState((s) => ({
          ...s,
          loadSelection:
            units === null ? omit(s.loadSelection, id) : { ...s.loadSelection, [id]: units },
        })),
      setPlanned: (id, hours) =>
        setState((s) => {
          const original = s.appliances.find((a) => a.id === id)?.hours;
          return {
            ...s,
            planned:
              original !== undefined && hours >= original
                ? omit(s.planned, id)
                : { ...s.planned, [id]: Math.max(0, hours) },
          };
        }),
      resetPlanned: () => setState((s) => ({ ...s, planned: {} })),
      loadDemo: () => setState(buildDemoState(newId)),
      clearAll: () => setState(emptyState()),
    }),
    [],
  );

  const value = useMemo<HouseholdValue>(
    () => ({
      state,
      ready,
      hasPersonalData:
        !state.isDemo && (state.appliances.length > 0 || state.customCategories.length > 0),
      actions,
    }),
    [state, ready, actions],
  );

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

export function useHousehold(): HouseholdValue {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error("useHousehold must be used inside HouseholdProvider");
  return ctx;
}

export interface CategoryOption {
  id: string;
  name: string;
  builtIn: boolean;
}

/** Display names: translated for presets and built-in categories, verbatim for user text. */
export function useLabels() {
  const { state } = useHousehold();
  const { t, locale } = useI18n();

  return useMemo(() => {
    const categories: CategoryOption[] = [
      ...BUILT_IN_CATEGORIES.map((id) => ({ id, name: t(`cat_${id}`), builtIn: true })),
      ...state.customCategories.map((c) => ({ id: c.id, name: c.name, builtIn: false })),
    ].sort((a, b) => a.name.localeCompare(b.name, locale));

    const categoryName = (id: string) =>
      isBuiltInCategory(id)
        ? t(`cat_${id}`)
        : (state.customCategories.find((c) => c.id === id)?.name ?? "—");

    const applianceName = (a: Pick<Appliance, "presetId" | "customName">) => {
      if (a.customName !== null) return a.customName;
      const preset = findPreset(a.presetId);
      return preset ? t(`ap_${preset.id}`) : "—";
    };

    return { categories, categoryName, applianceName };
  }, [state.customCategories, t, locale]);
}
