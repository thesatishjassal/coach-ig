/** What a visitor can do on the public page. Anyone can call these, so each one is counted and checked again. */
import "server-only";
import { HttpError, json, readJson, route } from "./http";
import { getRuntime } from "./runtime";
import { coachOf } from "./session";

export const visitorRoute = (work, { whileOpen = false, needs } = {}) =>
  route(async (request, { slug }) => {
    const { coach } = await coachOf(slug);
    if (needs && !coach.paymentOptions()[needs])
      throw new HttpError(400, "That way to pay isn’t set up");
    if (!coach.allowRequest()) {
      throw new HttpError(429, "It’s busy right now. Please try again in a few minutes.");
    }
    const payload = await readJson(request);
    if (whileOpen && getRuntime().isShut(coach))
      throw new HttpError(400, "New bookings are paused right now");
    return json(await work(coach, payload));
  });
