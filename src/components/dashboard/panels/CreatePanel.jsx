"use client";

import { useDashboard } from "../DashboardProvider";
import { PanelTop } from "../parts/PanelTop";
import { RowButton } from "../parts/RowButton";

/** The plus button: put something in the calendar. */
export function CreatePanel() {
  const { openPanel } = useDashboard();
  return (
    <>
      <PanelTop title="Add to your calendar" />
      <ul className="feed">
        <RowButton
          icon="booking"
          title="Booking"
          sub="Book someone in yourself"
          onClick={() => openPanel({ kind: "new" })}
        />
        <RowButton
          icon="clock"
          title="Blocked time"
          sub="Keep an hour or more free"
          onClick={() => openPanel({ kind: "block" })}
        />
      </ul>
    </>
  );
}
