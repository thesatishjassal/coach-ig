import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as Store from "@/lib/domain/booking";
import { isExpected, messageOf, say } from "@/lib/domain/errors";
import { ServiceError } from "./integrations";
import { getRuntime } from "./runtime";

const TAKEN =
  "Sorry, that time was taken while you were paying. We’ve refunded you in full. Please pick another time.";

/** The page waits a moment for the private meeting link, then goes on without it. */
export async function withMeetingLink(coach, result) {
  if (!result.bookingId) return result;
  await Promise.race([
    coach.integrations
      .meeting(result.bookingId)
      .catch((error) => console.error("Meeting:", messageOf(error))),
    new Promise((resolve) => setTimeout(resolve, 6000)),
  ]);
  const booking = Store.byId(coach.read().bookings, result.bookingId);
  coach.soon();
  return booking?.link ? { ...result, meetingLink: booking.link } : result;
}

/** Books a paid session. If the time has gone, gives the money back and says so. */
async function bookPaid(coach, payload, giveBack) {
  try {
    return coach.change("event.paid", payload).result;
  } catch (error) {
    if (messageOf(error) !== "taken") throw error;
    await giveBack();
    if (!(coach.read().hours.refunded || []).includes(payload.stripeId)) {
      coach.change("event.refunded", { stripeId: payload.stripeId });
    }
    throw say(TAKEN);
  }
}

/** Turns a finished Stripe payment into a booking. Safe to run twice for the same payment. */
export async function finishStripe(coach, intent) {
  const meta = intent.metadata || {};
  if (meta.app !== "falcoon-coach") return null;
  if (intent.status !== "succeeded") throw say("That payment hasn’t gone through");
  const { serviceId, start, token, name, email, phone, wa } = meta;
  return bookPaid(
    coach,
    { stripeId: intent.id, amount: intent.amount, serviceId, start, token, name, email, phone, wa },
    () =>
      coach.integrations.stripe(
        "POST",
        "refunds",
        { payment_intent: intent.id },
        `refund-${intent.id}`,
      ),
  );
}

/** PayPal orders waiting to be paid, kept on disk so a restart loses nothing. */
function pendingOrders(coach, add) {
  const file = path.join(coach.dir, "pending.json");
  let orders = {};
  try {
    orders = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    /* no orders yet */
  }
  if (!add) return orders;
  const recent = Object.entries(orders).filter(([, order]) => order.t >= Date.now() - 1728e5);
  orders = { ...Object.fromEntries(recent), ...add };
  fs.writeFileSync(file, JSON.stringify(orders), { mode: 0o600 });
  return orders;
}

export async function finishPaypal(coach, id) {
  const pending = pendingOrders(coach)[id];
  if (!pending) throw say("That payment isn’t for this page");
  const { paypal } = coach.integrations;
  let order;
  try {
    order = await paypal("POST", `/v2/checkout/orders/${id}/capture`, {}, `cap-${id}`);
  } catch (error) {
    order = await paypal("GET", `/v2/checkout/orders/${id}`);
    if (order.status !== "COMPLETED") {
      throw error instanceof ServiceError && error.status === 422
        ? say("PayPal couldn’t take that payment. Please try another way to pay.")
        : error;
    }
  }
  const capture = order.purchase_units[0].payments.captures[0];
  const paid = Math.round(capture.amount.value * 100);
  if (
    capture.status !== "COMPLETED" ||
    paid !== pending.amount ||
    capture.amount.currency_code.toLowerCase() !== pending.currency
  ) {
    throw say("PayPal is still checking that payment. We’ll be in touch.");
  }
  return bookPaid(coach, { ...pending, stripeId: `paypal_${id}`, captureId: capture.id }, () =>
    paypal("POST", `/v2/payments/captures/${capture.id}/refund`, {}, `refund-${id}`),
  );
}

/** Checks the order, keeps the time, works out the price here, and opens a payment for it. */
export async function startPayment(coach, method, payload) {
  const order = coach.change("event.checkout", payload).result;
  const { until, amount } = order;
  if (method === "paypal") {
    const merchant = coach.paymentOptions().paypalMerchant;
    const created = await coach.integrations.paypal("POST", "/v2/checkout/orders", {
      intent: "CAPTURE",
      purchase_units: [
        {
          ...(merchant ? { payee: { merchant_id: merchant } } : {}),
          description: order.service.slice(0, 120),
          amount: { currency_code: order.currency.toUpperCase(), value: (amount / 100).toFixed(2) },
        },
      ],
      application_context: { shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW" },
    });
    pendingOrders(coach, {
      [created.id]: {
        t: Date.now(),
        amount,
        currency: order.currency,
        serviceId: payload.serviceId,
        start: order.start,
        token: payload.token,
        name: order.name,
        email: order.email,
        phone: order.phone,
        wa: order.wa,
      },
    });
    return { id: created.id, until, amount };
  }
  const intent = await coach.integrations.stripe("POST", "payment_intents", {
    amount: String(amount),
    currency: order.currency,
    "allowed_payment_method_types[]": "card",
    receipt_email: order.email,
    description: `${order.service}, ${order.start.slice(0, 10)}`,
    "metadata[app]": "falcoon-coach",
    "metadata[serviceId]": payload.serviceId,
    "metadata[start]": order.start,
    "metadata[token]": payload.token,
    "metadata[name]": order.name,
    "metadata[email]": order.email,
    "metadata[phone]": order.phone,
    "metadata[wa]": order.wa,
  });
  return { clientSecret: intent.client_secret, until, amount };
}

/** Sends the money back where it came from, then marks it. */
export async function refund(coach, id) {
  const booking = Store.byId(coach.read().bookings, id);
  if (!booking || booking.payment !== "paid") throw say("This one hasn’t been paid");
  const { stripe, stripeKeys, paypal, paypalKeys } = coach.integrations;
  if (/^pi_/.test(booking.stripeId || "")) {
    if (!stripeKeys()) throw say("Connect Stripe again first");
    await stripe(
      "POST",
      "refunds",
      { payment_intent: booking.stripeId },
      `refund-${booking.stripeId}`,
    );
  } else if (booking.captureId) {
    if (!paypalKeys()) throw say("Connect PayPal again first");
    await paypal(
      "POST",
      `/v2/payments/captures/${booking.captureId}/refund`,
      {},
      `refund-${booking.captureId}`,
    );
  }
  return coach.change("markRefunded", { id });
}

/** Checks a webhook really came from Stripe, within the last five minutes. */
export function verifyStripeSignature(raw, header, secret) {
  const parts = (header || "").split(",").map((part) => part.split("="));
  const time = parts.find(([key]) => key === "t")?.[1];
  if (!secret || !time || !(Math.abs(Date.now() / 1000 - Number(time)) <= 300)) return false;
  const want = Buffer.from(
    crypto.createHmac("sha256", secret).update(`${time}.${raw}`).digest("hex"),
  );
  return parts.some(([key, value]) => {
    const got = Buffer.from(value || "");
    return key === "v1" && got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

/** Books the session a webhook tells us about. Refusals meant for the client don't make Stripe try again. */
export async function handlePaidWebhook(coach, event) {
  if (event.type !== "payment_intent.succeeded") return;
  await finishStripe(coach, event.data.object).catch((error) => {
    if (!isExpected(error)) throw error;
  });
  coach.soon();
}

/** The coach a Stripe Connect event is about. */
export const coachByStripeAccount = (account) =>
  account
    ? getRuntime()
        .all()
        .find((coach) => coach.integrations.keys().stripe?.acct === account)
    : undefined;
