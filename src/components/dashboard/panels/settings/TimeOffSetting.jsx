"use client";

import { Field } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";

export function TimeOffSetting() {
  const { state, view, act, run, tell } = useDashboard();
  const { timeOff } = state.hours;
  return (
    <>
      {timeOff.length ? (
        <ul className="lines">
          {timeOff.map((off) => (
            <li key={off.id} className="row" style={{ justifyContent: "space-between" }}>
              <span>
                <b>{off.label}</b>
                <br />
                <span className="mute">
                  {view.dayName(off.from)}
                  {off.to !== off.from && ` to ${view.dayName(off.to)}`}
                </span>
              </span>
              <button
                type="button"
                className="text"
                onClick={() =>
                  run(async () => {
                    await act("removeTimeOff", { id: off.id });
                    tell("Time off removed");
                  })
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mute">No time off planned.</p>
      )}
      <SaveForm
        /* empty again after each one is added */
        key={timeOff.length}
        style={{ marginTop: 16 }}
        sticky={false}
        submit="Add time off"
        onSave={async (data) => {
          await act("addTimeOff", Object.fromEntries(data));
          tell("Time off added");
        }}
      >
        <div className="pair">
          <Field label="From" name="from" type="date" required />
          <Field label="To" name="to" type="date" required />
        </div>
        <Field label="Label" name="label" placeholder="Holiday" />
      </SaveForm>
    </>
  );
}
