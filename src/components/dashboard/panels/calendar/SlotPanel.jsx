"use client";

import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";
import { SaveForm } from "../../parts/SaveForm";
import { LengthSelect } from "./LengthSelect";
import { useBlock } from "./use-block";

/** An empty time tapped in the calendar. */
export function SlotPanel({ day, time }) {
  const { view, openPanel } = useDashboard();
  const block = useBlock();
  return (
    <>
      <PanelTop title={`${view.longDay(day)}, ${time}`} />
      <button
        type="button"
        className="btn main full"
        onClick={() => openPanel({ kind: "new", day, time })}
      >
        Book someone in
      </button>
      <hr />
      <SaveForm
        sticky={false}
        submit="Block time"
        submitClass="btn"
        onSave={(data) => block(day, time, data)}
      >
        <LengthSelect label="Or block this time for" />
      </SaveForm>
    </>
  );
}
