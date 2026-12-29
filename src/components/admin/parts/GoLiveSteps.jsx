"use client";

import { STEPS } from "@/lib/domain/admin";
import { plural } from "@/lib/text";
import { stepsLeft } from "../admin-view";
import { useAdmin } from "../AdminProvider";

/** The checks before a page opens, and the button that opens it. */
export function GoLiveSteps({ coach, children }) {
  const { act, run, openPanel } = useAdmin();
  const left = stepsLeft(coach).length;
  return (
    <>
      <div className="steps">
        {STEPS.map(([key, label]) => (
          <label className="sw" key={key}>
            <input
              type="checkbox"
              role="switch"
              checked={!!coach.steps?.[key]}
              onChange={(event) => {
                const { checked } = event.target;
                void run(() => act("step", { id: coach.id, k: key, on: checked }));
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="row">
        <button
          type="button"
          className="btn main"
          disabled={left > 0}
          onClick={() =>
            run(async () => {
              await act("golive", { id: coach.id });
              openPanel({ kind: "told", id: coach.id, what: "golive" });
            })
          }
        >
          Put live
        </button>
        {children}
        {left > 0 && <span className="mute small">{plural(left, "step")} left</span>}
      </div>
    </>
  );
}
