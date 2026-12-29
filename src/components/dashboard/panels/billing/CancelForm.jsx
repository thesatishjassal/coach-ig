"use client";

import { billingOf } from "@/lib/domain/billing";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";

export function CancelForm() {
  const { state, view, act, tell, closePanel } = useDashboard();
  const { renews } = billingOf(state.account);
  async function cancel() {
    await act("cancelPlan");
    closePanel();
    tell("Plan cancelled");
  }
  return (
    <SaveForm submit="Cancel my plan" submitClass="btn bad" onSave={cancel}>
      <ul className="ticks plain">
        <li>You won’t be charged again.</li>
        <li>
          {renews
            ? `You’ve paid until ${view.longDay(renews)}. We’ll keep your page on until then.`
            : "We’ll keep your page on for any time you’ve already paid for."}
        </li>
        <li>Sessions already booked stay in your calendar. Refund any you can’t run.</li>
        <li>Download your client and payment lists before your page closes.</li>
      </ul>
      <button type="button" className="btn full" onClick={closePanel}>
        Keep my plan
      </button>
    </SaveForm>
  );
}
