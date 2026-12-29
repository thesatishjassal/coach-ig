"use client";

import { useState } from "react";
import { Field, Select, Switch, TextArea } from "@/components/ui/Field";
import { REGISTERED } from "@/lib/domain/automation";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { Choice } from "./Choice";
import { useSave } from "./use-save";

const KINDS = [
  ["sole", "Sole trader"],
  ["limited", "Limited company"],
];
const TAXES = [
  ["none", "No"],
  ["VAT", "Yes"],
];

/** The coach's own invoices, with what GOV.UK says they must show. */
export function InvoiceSetting() {
  const { state, openPanel } = useDashboard();
  const { invoice } = state.auto;
  const save = useSave();
  const [kind, setKind] = useState(invoice.kind);
  const [tax, setTax] = useState(invoice.tax === "VAT" ? "VAT" : "none");
  const limited = kind === "limited";
  return (
    <>
      <SaveForm
        onSave={(data) => save("saveInvoice", { ...Object.fromEntries(data), on: data.has("on") })}
      >
        <p className="mute" style={{ marginBottom: 14 }}>
          Every payment gets its own numbered invoice. You don’t have to do anything.
        </p>
        <Switch name="on" label="Make invoices for me" defaultChecked={invoice.on} />
        <Choice
          label="Your business is a"
          name="kind"
          options={KINDS}
          value={kind}
          onChange={setKind}
        />
        <Field
          label={limited ? "Registered company name" : "Your full name"}
          name="legal"
          defaultValue={invoice.legal}
          maxLength={120}
          required={limited}
          placeholder={limited ? "Your Company Ltd" : state.account.name}
          hint={
            limited
              ? "Exactly as it is at Companies House."
              : "Your business name shows as well, if you use one."
          }
        />
        {/* kept in the form while hidden, so switching and back loses nothing */}
        <div hidden={!limited}>
          <div className="pair">
            <Field
              label="Company number"
              name="companyNo"
              defaultValue={invoice.companyNo}
              maxLength={12}
              placeholder="01234567"
            />
            <Select label="Registered in" name="registered" defaultValue={invoice.registered}>
              {REGISTERED.map((place) => (
                <option key={place}>{place}</option>
              ))}
            </Select>
          </div>
        </div>
        <TextArea
          label={limited ? "Registered office address" : "Business address"}
          name="address"
          defaultValue={invoice.address}
          rows={3}
          maxLength={300}
          placeholder={"Street\nTown\nPostcode"}
          hint={
            limited
              ? "Companies must show this on their website too, so we add it to the foot of your page."
              : "Where legal papers can reach you."
          }
        />
        <Choice
          label="Are you VAT registered?"
          name="tax"
          options={TAXES}
          value={tax}
          onChange={setTax}
        />
        <p className="mute small" style={{ margin: "0 0 16px" }}>
          You must register once your sales go over £90,000 in 12 months.{" "}
          <a href="https://www.gov.uk/register-for-vat" target="_blank" rel="noopener noreferrer">
            Read more on GOV.UK
          </a>
        </p>
        <div hidden={tax === "none"}>
          <div className="pair">
            <Field
              label="VAT number"
              name="taxNo"
              defaultValue={invoice.taxNo}
              maxLength={30}
              placeholder="GB 123 4567 89"
            />
            <Field
              label="VAT rate (%)"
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
