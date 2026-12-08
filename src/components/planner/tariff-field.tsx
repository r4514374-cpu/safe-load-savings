import { useHousehold } from "@/hooks/use-household";
import { useI18n } from "@/i18n";
import { validate } from "@/lib/energy";
import { DEMO_TARIFF } from "@/lib/household-state";

import { Note } from "./bits";
import { NumberField } from "./number-field";

/** The one tariff input, shared by the calculator and the savings planner. */
export function TariffField({ idPrefix }: { idPrefix: string }) {
  const { state, actions } = useHousehold();
  const { t, fmt } = useI18n();
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          id={`${idPrefix}-tariff`}
          label={t("tariff")}
          value={state.tariff}
          validate={validate.tariff}
          onCommit={actions.setTariff}
          allowEmpty
          hint={t("tariffHelp")}
        />
        <NumberField
          id={`${idPrefix}-billing-days`}
          label={t("billingDays")}
          value={state.billingDays}
          validate={validate.billingDays}
          onCommit={(days) => {
            if (days !== null) actions.setBillingDays(days);
          }}
          hint={t("unitNote")}
        />
      </div>
      {state.isDemo && state.tariff === DEMO_TARIFF && (
        <Note className="mt-3 rounded-md bg-caution-soft px-3 py-2 text-caution-foreground">
          {t("tariffDemoNote", { rate: fmt.currency(DEMO_TARIFF) })}
        </Note>
      )}
    </div>
  );
}
