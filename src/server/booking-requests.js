/** What a visitor can do on the public page. Anyone can call these, so each one is counted and checked again. */
import "server-only";
import { HttpError, json, readJson, route } from "./http";
import { getRuntime } from "./runtime";
import { coachOf } from "./session";

/** The address the request came from. The first one listed is the visitor, the rest are servers on the way. */
const visitorOf = (request) =>
  (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

export const visitorRoute = (work, { whileOpen = false, needs } = {}) =>
  route(async (request, { slug }) => {
    const { coach } = await coachOf(slug);
    if (needs && !coach.paymentOptions()[needs])
      throw new HttpError(400, "That way to pay isn’t set up");
    if (!coach.allowRequest(visitorOf(request))) {
      throw new HttpError(429, "It’s busy right now. Please try again in a few minutes.");
    }
    const payload = await readJson(request);
    if (whileOpen && !getRuntime().isOpen(coach))
      throw new HttpError(400, "New bookings are paused right now");
    return json(await work(coach, payload));
  });
