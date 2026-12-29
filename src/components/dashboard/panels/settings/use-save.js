"use client";

import { useDashboard } from "../../DashboardProvider";

/** Saves, closes the panel and says so. */
export function useSave() {
  const { act, closePanel, tell } = useDashboard();
  return async (action, payload) => {
    await act(action, payload);
    closePanel();
    tell("Saved");
  };
}
