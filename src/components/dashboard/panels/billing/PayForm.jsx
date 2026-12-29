"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { cardToSave, debitToSave } from "@/lib/card";
import { PLAN } from "@/lib/company";
import { billingOf, methodName } from "@/lib/domain/billing";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "../settings/use-save";
import { CardFields } from "./CardFields";
import { DebitFields } from "./DebitFields";
import { PaypalFields } from "./PaypalFields";

/** Each way to pay: its name, its fields, its button, and the little that is saved about it. */
const WAYS = {
  card: ["Card", CardFields, "Save card", cardToSave],
  debit: ["Direct Debit", DebitFields, "Set up Direct Debit", debitToSave],
  paypal: ["PayPal", PaypalFields, "Use PayPal", (values) => ({ kind: "paypal", ...values })],
};

/**
 * How the coach pays Falcoon. Card and bank numbers are checked here and stay in the browser: only the
 * last four digits are sent. To take real payments, swap the fields for Stripe's own, which must
 * collect the numbers themselves.
 */
export function PayForm() {
  const { state } = useDashboard();
  const { method } = billingOf(state.account);
  const save = useSave();
  const [kind, setKind] = useState(method?.kind ?? "card");
  const [, Fields, submit, toSave] = WAYS[kind];
  return (
    <>
      {!PLAN.charging && (
        <p className="note">
          Falcoon isn’t taking payments yet. Please don’t use a real card or account: try card 4242
          4242 4242 4242 with any future date and any 3 digits.
        </p>
      )}
      {method && <p className="mute now">Now: {methodName(method)}</p>}
      <Segmented
        full
        label="Ways to pay"
        value={kind}
        options={Object.entries(WAYS).map(([key, [name]]) => [key, name])}
        onChange={setKind}
      />
      <SaveForm
        key={kind}
        submit={submit}
        autoComplete={PLAN.charging ? "on" : "off"}
        onSave={(data) => save("savePayMethod", toSave(Object.fromEntries(data)))}
      >
        <Fields />
      </SaveForm>
      {method && (
        <div className="under">
          <button type="button" className="text badt" onClick={() => save("removePayMethod")}>
            Remove {methodName(method)}
          </button>
        </div>
      )}
    </>
  );
}
