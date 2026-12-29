/** Everything the dashboard screens work out from the coach's records. No figure is typed in by hand. */
import * as Auto from "@/lib/domain/automation";
import * as Store from "@/lib/domain/booking";
import { firstName, formatDay, formatMoney, mailLink, whatsappLink } from "@/lib/text";

export const CARD_LABELS = {
  booking: "New booking",
  payment: "Payment received",
  moved: "Client moved a session",
  cancelled: "Client cancelled",
  soon: "Session starts in 10 minutes",
  review: "New review",
};

export function createView(state, now, slug, site) {
  const { account, bookings } = state;
  const tz = account.timezone;
  const ts = (time) => (typeof time === "number" ? time : Date.parse(time));

  const day = (time) => Store.dayOf(ts(time), tz);
  const time = (at) => Store.timeOf(ts(at), tz);
  const today = day(now);
  const money = (amount) => formatMoney(amount, account.currency);

  function dayName(d) {
    if (d === today) return "Today";
    if (d === Store.addDays(today, 1)) return "Tomorrow";
    if (d === Store.addDays(today, -1)) return "Yesterday";
    const year = d.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {};
    return formatDay(d, { weekday: "short", day: "numeric", month: "short", ...year });
  }
  const lower = (text) => text.replace(/^(Today|Tomorrow|Yesterday)/, (word) => word.toLowerCase());
  const whenText = (at) => `${dayName(day(at))}, ${time(at)}`;
  /** The same, for the middle of a sentence. */
  const midText = (at) => lower(whenText(at));
  const midDay = (at) => lower(dayName(day(at)));
  const longDay = (d) => formatDay(d, { weekday: "long", day: "numeric", month: "long" });

  function span(ms) {
    const m = Math.max(1, Math.round(ms / Store.MIN));
    if (m < 60) return `${m} min`;
    if (m < 1440) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
    return `${Math.round(m / 1440)}${m < 2160 ? " day" : " days"}`;
  }
  function ago(at) {
    const ms = now - Date.parse(at);
    if (ms < 90_000) return "Just now";
    return ms < 36e5 ? `${Math.round(ms / Store.MIN)} min ago` : time(at);
  }

  const client = (id) =>
    Store.byId(state.clients, id) ?? {
      id,
      name: "Removed client",
      phone: "",
      email: "",
      note: "",
      since: null,
    };
  const status = (booking) => Store.statusOf(booking, now);
  const sorted = [...bookings].sort((a, b) => (a.start < b.start ? -1 : 1));
  const sum = (list) => list.reduce((total, booking) => total + booking.price, 0);
  const paidBetween = (from, to) =>
    bookings.filter(
      (b) => b.payment === "paid" && ts(b.paidAt ?? "") >= from && ts(b.paidAt ?? "") < to,
    );
  const midnight = (d) => Store.toTs(d, "00:00", tz);
  const toPay = sorted.filter(
    (b) => b.payment === "unpaid" && b.status !== "cancelled" && b.price > 0,
  );
  const toRefund = sorted.filter((b) => b.payment === "paid" && b.status === "cancelled");

  /** The page on this site, or one session's own page. */
  const pagePath = (serviceId) => {
    const service = serviceId ? Store.byId(state.services, serviceId) : undefined;
    return `/${slug}/page${service ? `/${Store.slug(state.services, service)}` : ""}`;
  };
  const absolute = (path) => new URL(path, site).href;
  const joinLink = (booking) => booking.link || account.meetingLink;
  const linked = (name) => !!state.auto.links[name]?.on;

  /* ---- messages open the coach's own WhatsApp or email ---- */
  function words(kind, c, b) {
    const sign = `\n\n${account.name.split(" ")[0]}`;
    const hi = `Hi ${firstName(c.name)},`;
    if (!b || kind === "hello") return `${hi}${sign}`;
    const session = b.service.toLowerCase();
    const at = `${longDay(day(b.start))} at ${time(b.start)}`;
    const text = {
      unpaid: `your ${session} is on ${at}. The ${money(b.price)} payment is still to do${account.paymentLink ? `. You can pay here: ${account.paymentLink}` : "."}`,
      moved: `I’ve moved your ${session} to ${at}. Let me know if that doesn’t work for you.`,
      cancelled: `I’ve had to cancel your ${session} on ${at}. Reply here and we’ll find another time.`,
      review: `thanks for your ${session}. Could you leave a short review? It takes a minute: ${absolute(pagePath())}?review=${b.reviewKey}`,
      booked: `you’re booked in for your ${session} on ${at}.${joinLink(b) ? ` Join here: ${joinLink(b)}` : ""}`,
    };
    return `${hi} ${text[kind]}${sign}`;
  }
  const emailLink = (c, kind = "hello", b) => mailLink(c.email, "Your session", words(kind, c, b));
  /** Whichever way this client can be reached. */
  function contact(c, kind = "hello", b) {
    const text = words(kind, c, b);
    const whatsapp = whatsappLink(c.phone, text);
    if (whatsapp) return { href: whatsapp, how: "WhatsApp" };
    const email = mailLink(c.email, "Your session", text);
    return email ? { href: email, how: "Email" } : null;
  }

  /** Paid through the booking page, so it can be refunded from here. */
  const paidOnline = (b) => /^pi_/.test(b.stripeId || "") || !!b.captureId;
  /** True when the client is told by email without the coach doing anything. */
  const emailsItself = (b, rule) =>
    !!(client(b.clientId).email && Auto.mailBy(state.auto) && Auto.rule(state.auto, rule).on);

  function describe(n) {
    const b = Store.byId(bookings, n.bookingId);
    const session = b?.service ?? "Session";
    const start = n.start || b?.start || n.at;
    const price = money(b?.price ?? 0);
    const at = midText(start);
    switch (n.type) {
      case "booking":
        return { what: "booked a session", detail: `${session}, ${at}` };
      case "payment":
        return { what: `paid ${price}`, detail: `${session}, ${at}` };
      case "moved":
        return { what: "moved a session", detail: `From ${midText(n.from || start)} to ${at}` };
      case "cancelled":
        return {
          what: "cancelled",
          detail: `${session}, ${at}${b?.payment === "paid" ? `. ${price} to refund` : ""}`,
        };
      case "review":
        return {
          what: "left a review",
          detail: `${n.stars || 0} out of 5 stars, ${session.toLowerCase()}`,
        };
      case "soon":
        return { what: "is up next", detail: `${session} at ${time(start)}` };
    }
  }

  return {
    words,
    now,
    tz,
    today,
    day,
    time,
    money,
    dayName,
    whenText,
    midText,
    midDay,
    longDay,
    span,
    ago,
    client,
    status,
    sorted,
    sum,
    paidBetween,
    midnight,
    toPay,
    toRefund,
    pagePath,
    absolute,
    joinLink,
    linked,
    emailLink,
    contact,
    paidOnline,
    emailsItself,
    describe,
    unread: state.notifications.filter((n) => !n.read).length,
  };
}
