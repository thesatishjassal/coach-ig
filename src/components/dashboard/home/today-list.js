/** The short list on Home: what a coach can finish today. Everything here comes from their own records. */
import * as Store from "@/lib/domain/booking";
import { firstName } from "@/lib/text";

const WEEK = 7 * Store.DAY;

/** Setting up comes first, then money, then the people they have just seen. */
export function todayList(state, view, place) {
  const list = [];
  const { account, page } = state;
  const { now } = view;

  if (!page.photo)
    list.push({ key: "photo", icon: "page", title: "Add your photo", sub: "People book a face" });
  if (!place)
    list.push({
      key: "place",
      icon: "video",
      title: "Choose where you meet",
      sub: "Then every booking gets a link",
    });
  if (!view.linked("stripe") && !view.linked("paypal") && !account.paymentLink)
    list.push({
      key: "pay",
      icon: "payment",
      title: "Let clients pay you online",
      sub: "Connect Stripe or PayPal",
    });

  for (const booking of view.toRefund)
    list.push({
      key: `refund-${booking.id}`,
      kind: "refund",
      booking,
      title: `Refund ${view.money(booking.price)} to ${view.client(booking.clientId).name}`,
      sub: `Cancelled ${booking.service.toLowerCase()}`,
    });
  const owes = (booking) => ({
    key: `owes-${booking.id}`,
    kind: "owes",
    booking,
    title: `${view.client(booking.clientId).name} owes ${view.money(booking.price)}`,
    sub: `${booking.service}, ${view.midText(booking.start)}`,
  });
  const over = (booking) => Store.end(booking) <= now;
  list.push(...view.toPay.filter(over).map(owes));

  const seen = view.sorted.filter(
    (booking) => view.status(booking) === "done" && now - Store.end(booking) < WEEK,
  );
  for (const booking of seen.toReversed()) {
    const client = view.client(booking.clientId);
    if (!booking.reviewed && !booking.reviewKey)
      list.push({
        key: `review-${booking.id}`,
        kind: "review",
        booking,
        title: `Ask ${firstName(client.name)} for a review`,
        sub: `Seen ${view.midDay(booking.start)}`,
      });
  }

  list.push(...view.toPay.filter((booking) => !over(booking)).map(owes));

  const ahead = view.sorted.some(
    (booking) =>
      booking.status === "booked" &&
      Store.start(booking) > now &&
      Store.start(booking) < now + WEEK,
  );
  if (!ahead && page.published && state.status === "live")
    list.push({
      key: "share",
      icon: "link",
      title: "Share your page",
      sub: "Nothing booked in the next 7 days",
    });
  return list;
}

/** Enough to matter, few enough to finish. */
const PER_DAY = 5;

/** The day's five are chosen once and kept, so finishing one doesn't pull in another. */
export function pickToday(picked, keys) {
  return [...picked, ...keys.filter((key) => !picked.includes(key))].slice(
    0,
    Math.max(PER_DAY, picked.length),
  );
}
