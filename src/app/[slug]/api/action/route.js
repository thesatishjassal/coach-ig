import { HttpError, json, readJson, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { ownerOf } from "@/server/session";

/** Everything a coach can change in their dashboard. "event." actions belong to the server alone. */
export const POST = route(async (request, { slug }) => {
  const { coach } = await ownerOf(slug);
  const { action, payload } = await readJson(request);
  if (typeof action !== "string" || action.startsWith("event."))
    throw new HttpError(400, "Unknown action");
  const { state, result } = coach.change(action, payload);
  coach.soon();
  return json({ state: getRuntime().dashboardState(coach, state), result });
});
