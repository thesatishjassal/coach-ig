/** Calls that come from other companies' servers, not from a browser. */
import "server-only";
import { EVENTS_KEY } from "./config";
import { HttpError, json, readJson, readText } from "./http";
import { handlePaidWebhook, verifyStripeSignature } from "./payments";
import { getRuntime } from "./runtime";
import { sameSecret } from "./session";

const EVENTS = ["booking", "payment", "move", "cancel"];

/** Older links leave out the coach's name. They belong to the first coach. */
export function firstCoach() {
  const coach = getRuntime().byId("k1");
  if (!coach) throw new HttpError(404, "Not found");
  return coach;
}

/** Bookings, payments, moves and cancellations from Make.com or another tool. */
export async function receiveEvent(coach, request) {
  if (!EVENTS_KEY || !sameSecret(request.headers.get("x-key") || "", EVENTS_KEY)) {
    throw new HttpError(401, "Wrong or missing key");
  }
  const payload = await readJson(request);
  if (payload.type === "booking" && getRuntime().isShut(coach)) {
    throw new HttpError(400, "New bookings are paused right now");
  }
  const action = `event.${EVENTS.includes(payload.type) ? payload.type : ""}`;
  const { result } = coach.change(action, payload);
  coach.soon();
  return json({ ok: true, ...result });
}

/** For coaches who pasted their own Stripe keys before Connect. */
export async function receiveStripe(coach, request) {
  const raw = await readText(request, 1_000_000);
  const secret = coach.integrations.stripeKeys()?.wh;
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret)) {
    throw new HttpError(400, "Bad signature");
  }
  await handlePaidWebhook(coach, JSON.parse(raw));
  return json({ received: true });
}
