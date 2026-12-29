import "server-only";
import * as Store from "@/lib/domain/booking";
import { getRuntime } from "./runtime";

/** The coach's records, with any "starts in 10 minutes" notice added first. */
export function loadDashboard(coach) {
  const state = coach.read();
  const old = structuredClone(state);
  if (Store.sweep(state, Date.now())) coach.write(old, state);
  return getRuntime().dashboardState(coach, state);
}

/** The time a page was drawn, so the first draw in the browser matches it. */
export const drawnAt = () => Date.now();
