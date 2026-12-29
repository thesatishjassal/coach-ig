"use client";

import { Field } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";
import { SaveForm } from "../../parts/SaveForm";
import { LengthSelect } from "./LengthSelect";
import { useBlock } from "./use-block";

export function BlockPanel() {
  const { view } = useDashboard();
  const block = useBlock();
  return (
    <>
      <PanelTop title="Block time" />
      <SaveForm
        sticky={false}
        submit="Block time"
        submitClass="btn main full"
        onSave={(data) => block(String(data.get("day")), String(data.get("time")), data)}
      >
        <Field
          label="Day"
          name="day"
          type="date"
          defaultValue={view.today}
          min={view.today}
          required
        />
        <div className="pair">
          <Field label="From" name="time" type="time" defaultValue="09:00" required />
          <LengthSelect label="For" />
        </div>
      </SaveForm>
    </>
  );
}
