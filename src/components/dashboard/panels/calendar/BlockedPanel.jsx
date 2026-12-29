"use client";

import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";

export function BlockedPanel({ id }) {
  const { state, view, act, run, tell, closePanel } = useDashboard();
  const block = Store.byId(state.hours.blocks, id);
  if (!block) return <PanelTop title="This time is open" />;
  return (
    <>
      <PanelTop
        title="Blocked time"
        sub={`${view.longDay(view.day(block.start))}, ${view.time(block.start)} to ${view.time(block.end)}`}
      />
      <p style={{ marginBottom: 18 }}>Clients can’t book this time.</p>
      <button
        type="button"
        className="btn main"
        onClick={() =>
          run(async () => {
            await act("unblock", { id });
            closePanel();
            tell("Time opened again");
          })
        }
      >
        Open it again
      </button>
    </>
  );
}
