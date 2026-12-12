import { Pencil, Plus, Printer, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHousehold, useLabels, type ApplianceInput, type CategoryOption } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import { BarChart, type BarItem } from "@/components/planner/bar-chart";
import {
  FieldError,
  NativeSelect,
  Note,
  PageHeader,
  Panel,
  StatCard,
  inputClass,
} from "@/components/planner/bits";
import { Modal, ConfirmDialog } from "@/components/planner/modal";
import { NumberField } from "@/components/planner/number-field";
import { TariffField } from "@/components/planner/tariff-field";
import { PrintReport } from "@/components/planner/print-report";
import { PRESETS, type Preset } from "@/lib/catalogue";
import {
  calculateEnergyCharge,
  monthlyKwh,
  totalDailyKwh,
  totalMonthlyKwh,
  validate,
  type Appliance,
} from "@/lib/energy";
import { canDeleteCategory, categoryNameExists } from "@/lib/category-rules";

export function CalculatorPage() {
  const { state, actions } = useHousehold();
  const { t, fmt, locale } = useI18n();
  const { categories, categoryName, applianceName } = useLabels();
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<"category" | "name">("category");
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editing, setEditing] = useState<Appliance | null>(null);
  const [deleting, setDeleting] = useState<Appliance | null>(null);
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const filtered = state.appliances.filter((appliance) => filter === "all" || appliance.categoryId === filter);
    return [...filtered].sort((a, b) => {
      if (sort === "category") {
        const byCategory = categoryName(a.categoryId).localeCompare(categoryName(b.categoryId), locale);
        if (byCategory !== 0) return byCategory;
      }
      return applianceName(a).localeCompare(applianceName(b), locale);
    });
  }, [state.appliances, filter, sort, categoryName, applianceName, locale]);

  const groupedRows = useMemo(() => {
    const groups = new Map<string, { label: string; appliances: Appliance[] }>();
    for (const appliance of rows) {
      const current = groups.get(appliance.categoryId);
      if (current) {
        current.appliances.push(appliance);
      } else {
        groups.set(appliance.categoryId, {
          label: categoryName(appliance.categoryId),
          appliances: [appliance],
        });
      }
    }
    return Array.from(groups, ([id, group]) => ({ id, ...group })).sort((a, b) =>
      a.label.localeCompare(b.label, locale),
    );
  }, [rows, categoryName, locale]);

  const totalDaily = totalDailyKwh(state.appliances);
  const totalMonthly = totalMonthlyKwh(state.appliances, state.billingDays);
  const estimatedCost = calculateEnergyCharge(
    totalMonthly,
    state.tariff,
    state.tariffMode,
    state.slabs,
  );
  const catalogue = useMemo(
    () => PRESETS.filter((preset) => applianceName({ presetId: preset.id, customName: null }).toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale))),
    [applianceName, locale, search],
  );

  const chartItems: BarItem[] = [...state.appliances]
    .map((appliance) => ({ appliance, amount: monthlyKwh(appliance, state.billingDays) }))
    .sort((a, b) => b.amount - a.amount)
    .map(({ appliance, amount }) => ({
      key: appliance.id,
      label: applianceName(appliance),
      value: amount,
      display: fmt.kwh(amount),
      note: t("shareOfTotal", { pct: totalMonthly > 0 ? fmt.share((amount / totalMonthly) * 100) : fmt.share(0) }),
    }));
  const highest = [...state.appliances].sort((a, b) => monthlyKwh(b, state.billingDays) - monthlyKwh(a, state.billingDays))[0];

  function addPreset(preset: Preset) {
    actions.addAppliance({
      presetId: preset.id,
      customName: null,
      categoryId: preset.categoryId,
      quantity: 1,
      watts: preset.watts,
      volts: preset.volts,
      supply: preset.supply,
      hours: preset.hours,
    });
    toast.success(t("added", { name: applianceName({ presetId: preset.id, customName: null }) }));
  }

  function saveAppliance(input: ApplianceInput, name: string, initial: Appliance | null) {
    if (initial) {
      actions.updateAppliance(initial.id, input);
      toast.success(t("saved", { name }));
    } else {
      actions.addAppliance(input);
      toast.success(t("added", { name }));
    }
    setEditorOpen(false);
    setEditing(null);
  }

  function confirmDelete() {
    if (!deleting) return;
    const name = applianceName(deleting);
    actions.deleteAppliance(deleting.id);
    toast.success(t("deleted", { name }));
    setDeleting(null);
  }

  return (
    <>
    <PrintReport />
    <div className="space-y-6 print:hidden">
      <PageHeader title={t("navCalculator")} intro={t("calcIntro")} />
      <section aria-label={t("statMonthly")} className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t("statCost")}
          value={estimatedCost === null ? "—" : fmt.currency(estimatedCost)}
          hint={estimatedCost === null ? t("enterTariff") : t("forBillingPeriod", { days: state.billingDays })}
          featured
        />
        <StatCard
          label={t("statMonthly")}
          value={fmt.kwh(totalMonthly)}
          hint={t("forBillingPeriod", { days: state.billingDays })}
        />
        <StatCard
          label={t("statDaily")}
          value={fmt.kwh(totalDaily)}
          hint={estimatedCost === null ? undefined : t("dailyCostHint", { cost: fmt.currency(estimatedCost / state.billingDays) })}
        />
      </section>
      {highest && totalMonthly > 0 && (
        <p className="-mt-2 text-sm text-muted-foreground">
          {t("topApplianceInsight", {
            name: applianceName(highest),
            pct: fmt.share((monthlyKwh(highest, state.billingDays) / totalMonthly) * 100),
          })}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,62fr)_minmax(0,38fr)] xl:items-start">
      <Panel
        title={t("yourAppliances")}
        action={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCatalogueOpen(true)}>
              <Plus aria-hidden="true" />
              {t("addFromCatalogue")}
            </Button>
            <Button variant="outline" onClick={() => setEditorOpen(true)}>
              <Plus aria-hidden="true" />
              {t("addCustom")}
            </Button>
            <Button variant="ghost" onClick={() => setCategoryOpen(true)}>
              <SlidersHorizontal aria-hidden="true" />
              {t("manageCategories")}
            </Button>
          </div>
        }
      >
        {state.appliances.length > 0 && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="min-w-0">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">{t("filterCategory")}</span>
              <NativeSelect value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option value="all">{t("allCategories")}</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </NativeSelect>
            </label>
            <label className="min-w-0">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">{t("sortBy")}</span>
              <NativeSelect value={sort} onChange={(event) => setSort(event.target.value as "category" | "name")}>
                <option value="category">{t("sortCategory")}</option>
                <option value="name">{t("sortName")}</option>
              </NativeSelect>
            </label>
          </div>
        )}

        {state.appliances.length === 0 ? (
          <div className="border-y border-border py-8 text-center">
            <h3 className="font-semibold text-navy">{t("emptyTitle")}</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">{t("emptyBody")}</p>
            <Button className="mt-4" onClick={() => setCatalogueOpen(true)}><Plus aria-hidden="true" />{t("addFromCatalogue")}</Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="border-y border-border py-8 text-center text-sm text-muted-foreground">{t("emptyFilter")}</p>
        ) : (
          <>
            <div className="divide-y divide-border border-y border-border lg:hidden">
              {groupedRows.map((group) => (
                <section key={group.id} aria-label={group.label}>
                  <h3 className="bg-secondary px-3 py-2 text-sm font-semibold text-navy">{group.label}</h3>
                  <div className="divide-y divide-border px-3">
                    {group.appliances.map((appliance) => {
                      const name = applianceName(appliance);
                      return (
                        <article key={appliance.id} className="grid gap-3 py-4">
                          <div className="flex min-w-0 items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h4 className="break-words font-medium">{name}</h4>
                              <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">{fmt.volts(appliance.volts)} {appliance.supply}</p>
                            </div>
                            <div className="flex shrink-0 gap-1">
                              <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label={t("editNamed", { name })} title={t("editNamed", { name })} onClick={() => { setEditing(appliance); setEditorOpen(true); }}><Pencil aria-hidden="true" /></Button>
                              <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label={t("deleteNamed", { name })} title={t("deleteNamed", { name })} onClick={() => setDeleting(appliance)}><Trash2 aria-hidden="true" /></Button>
                            </div>
                          </div>
                          <dl className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
                            <DataPoint label={t("colQty")} value={fmt.number(appliance.quantity)} />
                            <DataPoint label={t("colPower")} value={fmt.watts(appliance.watts)} />
                            <DataPoint label={t("colHours")} value={t("hoursPerDay", { h: fmt.number(appliance.hours) })} />
                          </dl>
                          <p className="text-sm font-semibold tabular-nums text-foreground">
                            {fmt.kwh(monthlyKwh(appliance, state.billingDays))}
                            {state.tariffMode === "flat" && state.tariff !== null && <span className="ml-2 font-medium text-muted-foreground">· {fmt.currency(monthlyKwh(appliance, state.billingDays) * state.tariff)}</span>}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-3 pr-3 font-medium">{t("colAppliance")}</th>
                    <th className="py-3 px-2 text-right font-medium">{t("colQty")}</th>
                    <th className="py-3 px-2 text-right font-medium">{t("colPower")}</th>
                    <th className="py-3 px-2 text-right font-medium">{t("colHours")}</th>
                    <th className="py-3 px-2 text-right font-medium">{t("colMonthly")}</th>
                    <th className="py-3 pl-2 text-right font-medium">{t("colActions")}</th>
                  </tr>
                </thead>
                {groupedRows.map((group) => (
                  <tbody key={group.id} className="divide-y divide-border">
                    <tr className="bg-secondary/70"><th colSpan={6} scope="rowgroup" className="py-2 pl-3 text-left font-semibold text-navy">{group.label}</th></tr>
                    {group.appliances.map((appliance) => {
                      const name = applianceName(appliance);
                      return (
                        <tr key={appliance.id}>
                          <td className="py-3 pr-3"><span className="block font-medium">{name}</span><span className="block text-xs tabular-nums text-muted-foreground">{fmt.volts(appliance.volts)} {appliance.supply}</span></td>
                          <td className="px-2 py-3 text-right tabular-nums">{fmt.number(appliance.quantity)}</td>
                          <td className="px-2 py-3 text-right tabular-nums">{fmt.watts(appliance.watts)}</td>
                          <td className="px-2 py-3 text-right tabular-nums">{fmt.number(appliance.hours)}</td>
                          <td className="px-2 py-3 text-right tabular-nums">
                            <span className="block font-semibold">{fmt.kwh(monthlyKwh(appliance, state.billingDays))}</span>
                            {state.tariffMode === "flat" && state.tariff !== null && <span className="block text-xs text-muted-foreground">{fmt.currency(monthlyKwh(appliance, state.billingDays) * state.tariff)}</span>}
                          </td>
                          <td className="py-2 pl-2"><div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label={t("editNamed", { name })} title={t("editNamed", { name })} onClick={() => { setEditing(appliance); setEditorOpen(true); }}><Pencil aria-hidden="true" /></Button>
                            <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label={t("deleteNamed", { name })} title={t("deleteNamed", { name })} onClick={() => setDeleting(appliance)}><Trash2 aria-hidden="true" /></Button>
                          </div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                ))}
              </table>
            </div>
          </>
        )}
      </Panel>

      <aside className="space-y-6 xl:sticky xl:top-4" aria-label={t("tariffPanel")}>
        <Panel title={t("tariffPanel")}>
          <TariffField idPrefix="calculator" />
          {state.tariffMode === "slab" && <Note className="mt-3">{t("slabPerApplianceNote")}</Note>}
          <Note className="mt-3">{t("costDisclaimer")}</Note>
        </Panel>

      {chartItems.length > 0 && (
          <Panel title={t("breakdownTitle")}>
            <BarChart
              items={chartItems}
              summary={highest ? t("breakdownSummary", {
                name: applianceName(highest),
                kwh: fmt.kwh(monthlyKwh(highest, state.billingDays)),
                pct: fmt.share(totalMonthly > 0 ? (monthlyKwh(highest, state.billingDays) / totalMonthly) * 100 : 0),
              }) : ""}
            />
          </Panel>
        )}
        <Button variant="outline" className="h-11 w-full sm:h-10" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          {t("printButton")}
        </Button>
      </aside>
      </div>

      <Modal open={catalogueOpen} onOpenChange={setCatalogueOpen} title={t("catalogueTitle")} description={t("catalogueNote")}>
        <label className="mb-4 block">
          <span className="sr-only">{t("catalogueTitle")}</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input className={inputClass + " pl-9"} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("catalogueTitle")} />
          </span>
        </label>
        <ul className="max-h-[55dvh] divide-y divide-border overflow-y-auto">
          {catalogue.map((preset) => {
            const name = applianceName({ presetId: preset.id, customName: null });
            return <li key={preset.id} className="flex min-w-0 items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="break-words font-medium">{name}</p><p className="text-xs text-muted-foreground">{categoryName(preset.categoryId)} · {fmt.watts(preset.watts)} · {t("hoursPerDay", { h: fmt.number(preset.hours) })}</p></div>
              <Button className="shrink-0" variant="outline" aria-label={t("addNamed", { name })} onClick={() => addPreset(preset)}>{t("add")}</Button>
            </li>;
          })}
        </ul>
      </Modal>

      {editorOpen && (
        <ApplianceEditor
          key={editing?.id ?? "new"}
          initial={editing}
          categories={categories}
          applianceName={applianceName}
          onClose={() => { setEditorOpen(false); setEditing(null); }}
          onSave={(input, name) => saveAppliance(input, name, editing)}
        />
      )}
      <CategoryManager open={categoryOpen} onClose={() => setCategoryOpen(false)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => { if (!open) setDeleting(null); }}
        title={deleting ? t("deleteTitle", { name: applianceName(deleting) }) : t("delete")}
        body={t("deleteBody")}
        confirmLabel={t("delete")}
        destructive
        onConfirm={confirmDelete}
      />
    </div>
    </>
  );
}

function DataPoint({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium tabular-nums">{value}</dd></div>;
}

function ApplianceEditor({
  initial,
  categories,
  applianceName,
  onClose,
  onSave,
}: {
  initial: Appliance | null;
  categories: CategoryOption[];
  applianceName: (a: Pick<Appliance, "presetId" | "customName">) => string;
  onClose: () => void;
  onSave: (input: ApplianceInput, name: string) => void;
}) {
  const { t } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const presetLabel = initial ? applianceName(initial) : "";
  const [name, setName] = useState(initial ? initial.customName ?? presetLabel : "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "cooling");
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [watts, setWatts] = useState(initial?.watts ?? 100);
  const [volts, setVolts] = useState(initial?.volts ?? 230);
  const [hours, setHours] = useState(initial?.hours ?? 1);
  const [supply, setSupply] = useState<"AC" | "DC">(initial?.supply ?? "AC");
  const [nameError, setNameError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formRef.current?.querySelector('[aria-invalid="true"]')) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(true);
      return;
    }
    setNameError(false);
    const keepPresetLabel = initial?.customName === null && initial.presetId !== null && trimmed === presetLabel;
    onSave({
      presetId: initial?.presetId ?? null,
      customName: keepPresetLabel ? null : trimmed,
      categoryId,
      quantity,
      watts,
      volts,
      supply,
      hours,
    }, trimmed);
  }

  return (
    <Modal
      open
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={initial ? t("formEditTitle") : t("formAddTitle")}
      description={t("adapterNote")}
    >
      <form ref={formRef} onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="appliance-name" className="mb-1 block text-xs font-medium text-muted-foreground">{t("fName")}</label>
          <input id="appliance-name" className={inputClass} value={name} onChange={(event) => { setName(event.target.value); setNameError(false); }} aria-invalid={nameError || undefined} aria-describedby={nameError ? "appliance-name-error" : undefined} />
          <FieldError id="appliance-name-error" message={nameError ? t("errRequired") : null} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0"><span className="mb-1 block text-xs font-medium text-muted-foreground">{t("fCategory")}</span>
            <NativeSelect value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </NativeSelect>
          </label>
          <NumberField id="appliance-quantity" label={t("fQuantity")} value={quantity} validate={validate.quantity} onCommit={(value) => { if (value !== null) setQuantity(value); }} />
          <NumberField id="appliance-watts" label={t("fPower")} value={watts} validate={validate.power} onCommit={(value) => { if (value !== null) setWatts(value); }} />
          <NumberField id="appliance-volts" label={t("fVoltage")} value={volts} validate={validate.voltage} onCommit={(value) => { if (value !== null) setVolts(value); }} />
          <div>
            <label htmlFor="appliance-supply" className="mb-1 block text-xs font-medium text-muted-foreground">{t("fSupply")}</label>
            <NativeSelect id="appliance-supply" value={supply} onChange={(event) => setSupply(event.target.value as "AC" | "DC")}>
              <option value="AC">AC</option><option value="DC">DC</option>
            </NativeSelect>
          </div>
          <NumberField id="appliance-hours" label={t("fHours")} value={hours} validate={validate.hours} onCommit={(value) => { if (value !== null) setHours(value); }} hint={t("hoursHelp")} />
        </div>
        <p className="text-xs text-muted-foreground">{t("adapterNote")}</p>
        <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit">{initial ? t("save") : t("add")}</Button>
        </div>
      </form>
    </Modal>
  );
}

function CategoryManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useHousehold();
  const { t, locale } = useI18n();
  const { categories } = useLabels();
  const [newName, setNewName] = useState("");
  const [newError, setNewError] = useState<"errCategoryName" | "errCategoryExists" | null>(null);

  function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) { setNewError("errCategoryName"); return; }
    if (categoryNameExists(trimmed, categories, locale)) {
      setNewError("errCategoryExists");
      return;
    }
    actions.addCategory(trimmed);
    toast.success(t("catAdded", { name: trimmed }));
    setNewName("");
    setNewError(null);
  }

  function renameCategory(id: string, nextName: string) {
    const trimmed = nextName.trim();
    if (!trimmed || categoryNameExists(trimmed, categories, locale, id)) return false;
    actions.renameCategory(id, trimmed);
    toast.success(t("catRenamed", { name: trimmed }));
    return true;
  }

  return (
    <Modal open={open} onOpenChange={(next) => { if (!next) onClose(); }} title={t("catManageTitle")} description={t("catManageIntro")}>
      <div className="max-h-[50dvh] divide-y divide-border overflow-y-auto">
        {categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            used={!canDeleteCategory(category.id, state.appliances)}
            onRename={renameCategory}
            onDelete={() => { actions.deleteCategory(category.id); toast.success(t("catDeleted", { name: category.name })); }}
          />
        ))}
      </div>
      <form onSubmit={addCategory} className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <label htmlFor="new-category" className="mb-1 block text-xs font-medium text-muted-foreground">{t("newCategoryName")}</label>
          <input id="new-category" className={inputClass} value={newName} onChange={(event) => { setNewName(event.target.value); setNewError(null); }} aria-invalid={newError !== null || undefined} aria-describedby={newError ? "new-category-error" : undefined} />
          <FieldError id="new-category-error" message={newError ? t(newError) : null} />
        </div>
        <Button type="submit" className="sm:self-end"><Plus aria-hidden="true" />{t("catAdd")}</Button>
      </form>
    </Modal>
  );
}

function CategoryRow({
  category,
  used,
  onRename,
  onDelete,
}: {
  category: CategoryOption;
  used: boolean;
  onRename: (id: string, name: string) => boolean;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<"errCategoryExists" | "errCategoryName" | null>(null);
  return (
    <div className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-start">
      {category.builtIn ? (
        <div><p className="font-medium">{category.name}</p><p className="text-xs text-muted-foreground">{t("catBuiltIn")}</p></div>
      ) : (
        <div>
          <label htmlFor={`category-${category.id}`} className="sr-only">{t("catNameFor", { name: category.name })}</label>
          <input id={`category-${category.id}`} className={inputClass} value={name} onChange={(event) => { setName(event.target.value); setError(null); }} aria-invalid={error !== null || undefined} aria-describedby={error ? `category-${category.id}-error` : undefined} />
          <FieldError id={`category-${category.id}-error`} message={error ? t(error) : null} />
        </div>
      )}
      {!category.builtIn && <Button variant="outline" onClick={() => {
        if (!name.trim()) { setError("errCategoryName"); return; }
        setError(onRename(category.id, name) ? null : "errCategoryExists");
      }}>{t("rename")}</Button>}
      {!category.builtIn && <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label={t("deleteNamed", { name: category.name })} title={t("deleteNamed", { name: category.name })} disabled={used} onClick={onDelete}><Trash2 aria-hidden="true" /></Button>}
      {used && !category.builtIn && <Note className="sm:col-span-3">{t("catInUse")}</Note>}
    </div>
  );
}