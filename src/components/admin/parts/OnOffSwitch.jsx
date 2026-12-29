"use client";

import { nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";

/** Turns a coach's page and bookings on, or asks before turning them off. */
export function OnOffSwitch({ coach, label }) {
  const { act, run, openPanel } = useAdmin();
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        aria-label={label ? undefined : `${nameOf(coach)}, page and bookings`}
        checked={coach.status === "live"}
        onChange={(event) => {
          if (!event.target.checked) return openPanel({ kind: "off", id: coach.id });
          void run(async () => {
            await act("on", { id: coach.id });
            openPanel({ kind: "told", id: coach.id, what: "on" });
          });
        }}
      />
      {label}
    </label>
  );
}
