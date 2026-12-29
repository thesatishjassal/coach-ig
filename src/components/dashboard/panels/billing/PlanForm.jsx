"use client";

import { COMPANY, PLAN } from "@/lib/company";
import { billingOf, CYCLES } from "@/lib/domain/billing";
import { formatMoney } from "@/lib/text";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "../settings/use-save";

const saving = PLAN.price * 12 - PLAN.yearly;
const NOTES = {
  month: "Pay each month. Cancel any time.",
  year: `Pay once a year and save ${formatMoney(saving)}.`,
};

export function PlanForm() {
  const { cycle, renews, cancelledAt } = billingOf(useDashboard().state.account);
  const save = useSave();
  return (
    <SaveForm
      submit={cancelledAt ? "Start this plan" : "Save plan"}
      onSave={(data) => save("savePlan", { cycle: data.get("cycle") })}
    >
      <fieldset className="choices">
        <legend className="lab">Both plans include everything</legend>
        {Object.entries(CYCLES).map(([key, { name, price, per }]) => (
          <label key={key}>
            <input type="radio" name="cycle" value={key} defaultChecked={key === cycle} />
            <span>
              <b>{name}</b>
              <span className="mute">{NOTES[key]}</span>
            </span>
            <span className="cost">
              <b>{formatMoney(price)}</b> {per}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="mute small">
        {renews ? "The change starts with your next payment. " : ""}
        {COMPANY.vatNo ? "Prices include VAT." : "No VAT is added."}
      </p>
    </SaveForm>
  );
}
