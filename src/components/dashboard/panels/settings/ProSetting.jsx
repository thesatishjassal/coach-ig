"use client";

import { Field, Switch } from "@/components/ui/Field";
import { BODIES, proOf } from "@/lib/domain/professional";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "./use-save";

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** What UK clients check before they book. */
export function ProSetting() {
  const { state } = useDashboard();
  const pro = proOf(state.account);
  const save = useSave();
  const field = (name) => ({ name, defaultValue: pro[name] });
  return (
    <SaveForm
      onSave={(data) =>
        save("savePro", { ...Object.fromEntries(data), show: data.get("show") === "on" })
      }
    >
      <Switch name="show" label="Show these on my page" defaultChecked={pro.show} />
      <p className="mute small" style={{ marginBottom: 16 }}>
        They show under About you. Only add what is true today. Anything past its date comes off by
        itself.
      </p>
      <Field
        label="Main qualification"
        {...field("qualification")}
        maxLength={100}
        placeholder="Level 3 Personal Trainer"
      />
      <Field
        label="Professional body"
        {...field("body")}
        maxLength={80}
        list="bodies"
        placeholder={BODIES[state.page.type]?.[0] ?? "Name of the body"}
      />
      <datalist id="bodies">
        {(BODIES[state.page.type] ?? Object.values(BODIES).flat()).map((body) => (
          <option key={body} value={body} />
        ))}
      </datalist>
      <Field label="Membership or registration number" {...field("member")} maxLength={40} />
      <div className="pair">
        <Field label="Insured with" {...field("insurer")} maxLength={80} />
        <Field label="Insured until" {...field("insuredUntil")} type="date" />
      </div>
      <div className="pair">
        <Field label="First aid valid until" {...field("firstAidUntil")} type="date" />
        <Field label="DBS certificate date" {...field("dbs")} type="date" />
      </div>
      <Field
        label="ICO registration number"
        {...field("ico")}
        maxLength={20}
        hint="Just for your records. It isn’t shown on your page."
      />
      <details className="more">
        <summary>Do I need these?</summary>
        <div className="mute small guide">
          <p>
            <b>Data protection fee.</b> Most businesses that keep client details pay it to the ICO.{" "}
            <Out href="https://ico.org.uk/for-organisations/data-protection-fee/self-assessment/">
              Check if you do
            </Out>
          </p>
          <p>
            <b>DBS check.</b> It depends on who you work with, such as children.{" "}
            <Out href="https://www.gov.uk/find-out-dbs-check">Check on GOV.UK</Out>
          </p>
          <p>
            <b>Protected titles.</b> You must be registered with the HCPC to call yourself a
            physiotherapist or dietitian.{" "}
            <Out href="https://www.hcpc-uk.org/about-us/who-we-regulate/the-professions/">
              See the titles
            </Out>
          </p>
        </div>
      </details>
    </SaveForm>
  );
}
