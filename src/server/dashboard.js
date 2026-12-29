import "server-only";
import { startingSoon } from "@/lib/domain/booking";
import { getRuntime } from "./runtime";

/** The coach's records, with any "starts in 10 minutes" notice added first. */
export function loadDashboard(coach) {
  if (startingSoon(coach.look(), Date.now()).length) coach.change("event.soon");
  return getRuntime().dashboardState(coach);
}

/** The time a page was drawn, so the first draw in the browser matches it. */
export const drawnAt = () => Date.now();
