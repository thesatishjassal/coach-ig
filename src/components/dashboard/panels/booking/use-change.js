"use client";

import { useDashboard } from "../../DashboardProvider";

/** Saves one change to a booking, then says so. */
export function useChange(booking) {
  const { act, run, tell, openPanel } = useDashboard();
  return (action, said, extra = {}) =>
    run(async () => {
      await act(action, { id: booking.id, ...extra });
      openPanel({ kind: "booking", id: booking.id });
      tell(said);
    });
}
