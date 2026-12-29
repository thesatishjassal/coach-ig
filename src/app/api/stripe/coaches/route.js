import { HttpError, json, readText, route } from "@/server/http";
import { coachByStripeAccount, handlePaidWebhook, verifyStripeSignature } from "@/server/payments";

/** One Stripe webhook for every coach: Stripe says whose account it was. */
export const POST = route(async (request) => {
  const raw = await readText(request, 1_000_000);
  if (
    !verifyStripeSignature(
      raw,
      request.headers.get("stripe-signature"),
      process.env.STRIPE_WEBHOOK_SECRET,
    )
  ) {
    throw new HttpError(400, "Bad signature");
  }
  const event = JSON.parse(raw);
  const coach = coachByStripeAccount(event.account);
  if (coach) {
    await handlePaidWebhook(coach, event);
    if (event.type === "account.application.deauthorized") coach.integrations.gone("stripe");
  }
  return json({ received: true });
});
