"use client";

import { Field, TextArea } from "@/components/ui/Field";
import { billingOf } from "@/lib/domain/billing";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "../settings/use-save";

/** Who Falcoon's receipts are made out to. */
export function DetailsForm() {
  const { state } = useDashboard();
  const { details } = billingOf(state.account);
  const save = useSave();
  return (
    <SaveForm onSave={(data) => save("saveBillingDetails", Object.fromEntries(data))}>
      <Field
        label="Name on receipts"
        name="name"
        defaultValue={details.name}
        maxLength={120}
        required
        hint="Your own name, or your registered company name."
      />
      <Field
        label="Send receipts to"
        name="email"
        type="email"
        defaultValue={details.email}
        maxLength={120}
        required
      />
      <TextArea
        label="Billing address"
        name="address"
        defaultValue={details.address || state.auto.invoice.address}
        rows={3}
        maxLength={300}
        placeholder={"Street\nTown\nPostcode"}
      />
      <Field
        label="Your VAT number (if you have one)"
        name="vatNo"
        defaultValue={details.vatNo}
        maxLength={30}
        placeholder="GB 123 4567 89"
      />
    </SaveForm>
  );
}
