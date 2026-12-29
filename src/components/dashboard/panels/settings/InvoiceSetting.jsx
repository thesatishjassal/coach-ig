"use client";

import { useState } from "react";
import { Field, Switch, TextArea } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "./use-save";

const TAXES = [
  ["none", "No"],
  ["VAT", "VAT (UK)"],
  ["GST", "GST"],
];

export function InvoiceSetting() {
  const { state, openPanel } = useDashboard();
  const { invoice } = state.auto;
  const save = useSave();
  const [tax, setTax] = useState(invoice.tax);
  return (
    <>
      <SaveForm
        onSave={(data) => save("saveInvoice", { ...Object.fromEntries(data), on: data.has("on") })}
      >
        <p className="mute" style={{ marginBottom: 14 }}>
          Every payment gets its own numbered invoice. You don’t have to do anything.
        </p>
        <Switch name="on" label="Make invoices for me" defaultChecked={invoice.on} />
        <Field
          label="Name on the invoice"
          name="legal"
          defaultValue={invoice.legal}
          maxLength={120}
          placeholder={state.account.business || state.account.name}
          hint="Your own name, or your registered company name."
        />
        <TextArea
          label="Business address"
          name="address"
          defaultValue={invoice.address}
          rows={3}
          maxLength={300}
        />
        <fieldset className="two-way tax">
          <legend className="lab">Do you charge tax?</legend>
          {TAXES.map(([kind, label]) => (
            <label key={kind}>
              <input
                type="radio"
                name="tax"
                value={kind}
                checked={tax === kind}
                onChange={() => setTax(kind)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="mute small" style={{ margin: "10px 0 16px" }}>
          Not registered for VAT or GST? Choose No. If you’re not sure, ask an accountant before you
          switch it on.
        </p>
        {/* kept in the form while hidden, so switching to No and back loses nothing */}
        <div hidden={tax === "none"}>
          <div className="pair">
            <Field label="Tax number" name="taxNo" defaultValue={invoice.taxNo} maxLength={30} />
            <Field
              label="Rate (%)"
              name="rate"
              type="number"
              min={0}
              max={50}
              step="0.1"
              defaultValue={invoice.rate}
            />
          </div>
          <p className="mute small" style={{ marginBottom: 16 }}>
            Your prices already include it. A £60 session stays £60.
          </p>
        </div>
        <details className="more">
          <summary>Invoice numbers</summary>
          <Field
            label="Starts with"
            name="prefix"
            defaultValue={invoice.prefix}
            maxLength={12}
            hint={`The next one is ${invoice.prefix}${String(invoice.next).padStart(4, "0")}.`}
          />
        </details>
      </SaveForm>
      <div className="under">
        <button type="button" className="text" onClick={() => openPanel({ kind: "invoice" })}>
          See the latest invoice
        </button>
      </div>
    </>
  );
}
