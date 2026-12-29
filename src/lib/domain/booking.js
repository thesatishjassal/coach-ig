/**
 * The booking rules: reading free times, and every change a coach or client can make.
 * Pure functions over CoachState, used by the server to save and by the screens to show.
 */
import * as Auto from "./automation";
import { billingActions, vatNumber } from "./billing";
import { fail } from "./errors";
import { tagsOf, tagWords } from "./session-tags";
import * as Types from "./page-content";
import { professionalActions, publicPro } from "./professional";
import { addDays, DAY, dayOf, hhmm, MIN, mins, toTs, weekday } from "./time";

export * from "./time";

export const FILES = [
  "account",
  "services",
  "hours",
  "clients",
  "bookings",
  "notifications",
  "page",
  "auto",
];
export const KINDS = ["booking", "payment", "moved", "cancelled", "soon", "review"];
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/* ---- reading ---- */
export const byId = (list, id) => list.find((x) => x.id === id);
export const start = (b) => Date.parse(b.start);
export const end = (b) => start(b) + b.minutes * MIN;

export function statusOf(b, now) {
  if (b.status !== "booked") return b.status; // cancelled | no-show
  return end(b) <= now ? "done" : start(b) <= now ? "now" : "upcoming";
}
export const isOff = (s, day) => s.hours.timeOff.find((o) => o.from <= day && day <= o.to);
export function clash(s, from, to, ignoreId) {
  const b = s.bookings.find(
    (b) => b.id !== ignoreId && b.status === "booked" && start(b) < to && end(b) > from,
  );
  if (b) return { booking: b };
  const k = s.hours.blocks.find((k) => Date.parse(k.start) < to && Date.parse(k.end) > from);
  return k ? { block: k } : null;
}
/** Times already taken, as [from, to] pairs. Parsed once, however many slots are checked against them. */
const takenTimes = (s, ignoreId, holds = []) => [
  ...s.bookings
    .filter((b) => b.status === "booked" && b.id !== ignoreId)
    .map((b) => [start(b), end(b)]),
  ...[...s.hours.blocks, ...holds].map((x) => [Date.parse(x.start), Date.parse(x.end)]),
];
/** Start times on a day that are inside working hours and leave the gap around everything in taken. */
function timesAround(taken, s, day, minutes, now) {
  if (isOff(s, day)) return [];
  const gap = s.hours.gap * MIN,
    out = [];
  s.hours.week[DAYS[weekday(day)]].forEach(([a, z]) => {
    for (let m = mins(a); m + minutes <= mins(z); m += 15) {
      const t = toTs(day, hhmm(m), s.account.timezone),
        from = t - gap,
        to = t + minutes * MIN + gap;
      if (t > now && !taken.some(([a, z]) => a < to && z > from)) out.push(hhmm(m));
    }
  });
  return out;
}
/** Free start times on a day. ignoreId is a booking being moved, holds are times other visitors picked. */
export const openTimes = (s, day, minutes, now, ignoreId, holds) =>
  timesAround(takenTimes(s, ignoreId, holds), s, day, minutes, now);

/* A real offer: it has an end date, and the normal price comes back by itself after it. */
export function offerOf(s, now) {
  const o = Types.fill(s.page).offer;
  if (!o.on || !o.ends || !(o.percent > 0)) return null;
  const until = toTs(addDays(o.ends, 1), "00:00", s.account.timezone);
  return until > now ? { percent: o.percent, ends: o.ends, until, code: o.code } : null;
}
export const priceOf = (sv, offer) =>
  offer ? Math.round(sv.price * (100 - offer.percent)) / 100 : sv.price;
const activeHolds = (s, now, token) =>
  (s.hours.holds || []).filter((h) => h.until > now && h.token !== token);
/* What a limited company has to show on its website. Nothing for a sole trader. */
function companyOf(s) {
  const i = Auto.fill(s.auto).invoice;
  if (i.kind !== "limited" || !i.legal || !i.companyNo) return null;
  return {
    name: i.legal,
    number: i.companyNo,
    place: i.registered,
    address: i.address.replace(/\s*\n\s*/g, ", "),
  };
}
/* What the public page may show. No client details, only which times are free. */
export function publicView(s, now, token) {
  const a = s.account,
    tz = a.timezone,
    h = s.hours,
    from = now + h.noticeHours * 36e5,
    offer = offerOf(s, now),
    holds = activeHolds(s, now, token),
    p = Types.fill(s.page),
    rated = p.reviews.filter((r) => r.stars > 0);
  const rate = (l) =>
    l.length
      ? {
          average: Math.round((l.reduce((n, r) => n + r.stars, 0) / l.length) * 10) / 10,
          count: l.length,
        }
      : null;
  const by = Auto.rule(Auto.fill(s.auto), "meet").on && Auto.meetBy(Auto.fill(s.auto)),
    where =
      by === "google" || (!by && /meet\.google/.test(a.meetingLink))
        ? "Google Meet"
        : by === "zoom" || /zoom\./.test(a.meetingLink)
          ? "Zoom"
          : "Video call";
  const services = s.services
    .filter((v) => v.on)
    .map((v) => ({
      id: v.id,
      slug: slug(s.services, v),
      old: v.old || [],
      name: v.name,
      minutes: v.minutes,
      price: priceOf(v, offer),
      was: offer && v.price ? v.price : 0,
      summary: v.summary || "",
      detail: v.detail || "",
      includes: v.includes || [],
      faqs: v.faqs || [],
      image: v.image || "",
      video: v.video || "",
      rating: rate(rated.filter((r) => r.serviceId === v.id)),
      pay: tagsOf(v).pay,
      format: tagsOf(v).format,
      tags: tagWords({ ...v, price: priceOf(v, offer) }, where),
    }));
  const taken = takenTimes(s, null, holds).filter(([, to]) => to > now - DAY);
  const slots = {},
    first = dayOf(now, tz);
  if (a.takingBookings)
    new Set(services.map((v) => v.minutes)).forEach((m) => {
      const days = (slots[m] = {});
      for (let i = 0; i <= h.aheadDays; i++) {
        const d = addDays(first, i),
          l = timesAround(taken, s, d, m, from);
        if (l.length) days[d] = l;
      }
    });
  /* places left in the next 7 days: how many first-listed sessions still fit, one after another */
  let left = 0;
  const m0 = services[0] && services[0].minutes;
  if (m0 && slots[m0])
    for (let i = 0; i < 7; i++) {
      let free = -1;
      (slots[m0][addDays(first, i)] || []).forEach((t) => {
        if (mins(t) >= free) {
          left++;
          free = mins(t) + m0 + h.gap;
        }
      });
    }
  const rating = rate(rated);
  const { hidden, offer: _offer, arranged: _arranged, ...shown } = p;
  void [_offer, _arranged];
  const page = {
    ...shown,
    reviews: p.reviews
      .filter((r) => !r.hidden && (r.words || r.video))
      .map((r) => ({
        id: r.id,
        name: r.name,
        stars: r.stars || 0,
        words: r.words,
        video: r.video || "",
        serviceId: r.serviceId || "",
        verified: !!r.fromClient,
      })),
    sections: p.sections.filter((k) => !hidden.includes(k)),
  };
  return {
    name: a.name,
    business: a.business,
    company: companyOf(s),
    pro: publicPro(a, first),
    currency: a.currency,
    timezone: tz,
    takingBookings: a.takingBookings,
    today: first,
    now,
    services,
    slots,
    left,
    rating,
    where,
    wa: !!(
      s.auto &&
      s.auto.links &&
      s.auto.links.whatsapp &&
      s.auto.links.whatsapp.on &&
      !s.auto.links.whatsapp.wait
    ),
    whatsapp:
      p.whatsapp && a.phone
        ? a.phone
            .replace(/[^\d+]/g, "")
            .replace(/^\+|^00/, "")
            .replace(/^0/, "44")
        : "",
    offer: offer && {
      percent: offer.percent,
      ends: offer.ends,
      until: offer.until,
    },
    page,
  };
}

/* ---- changing ---- */
const text = (v, max) =>
  String(v == null ? "" : v)
    .trim()
    .slice(0, max || 200);
const link = (x) => {
  const v = text(x, 500);
  if (v && !/^https:\/\/\S+$/i.test(v)) fail("Links need to start with https://");
  return v;
};
const num = (v, lo, hi, what) => {
  const n = Number(v);
  if (v === "" || !Number.isFinite(n) || n < lo || n > hi)
    fail(what + " needs to be between " + lo + " and " + hi);
  return n;
};
const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
const nextId = (list, letter) =>
  letter + (list.reduce((m, x) => Math.max(m, +String(x.id).slice(1) || 0), 0) + 1);
const when = (v) => {
  const t = typeof v === "number" ? v : Date.parse(String(v));
  if (!Number.isFinite(t)) fail("That time isn\u2019t valid");
  return t;
};
const colour = (x) => {
  const v = String(x || "").toLowerCase();
  if (v && !/^#[0-9a-f]{6}$/.test(v)) fail("Pick a brand colour");
  return v;
};
const booking = (s, id) => byId(s.bookings, id) || fail("That booking no longer exists");

function notify(s, now, type, b, extra) {
  s.notifications.unshift(
    Object.assign(
      {
        id: nextId(s.notifications, "n"),
        type,
        bookingId: b.id,
        clientId: b.clientId,
        at: new Date(now).toISOString(),
        read: false,
      },
      extra,
    ),
  );
  s.notifications.length = Math.min(s.notifications.length, 300);
}
function findClient(s, p, now) {
  if (p.clientId) return byId(s.clients, p.clientId) || fail("That client no longer exists");
  const c = p.client || {},
    name = text(c.name, 80),
    email = text(c.email, 120).toLowerCase(),
    phone = text(c.phone, 30);
  if (!name) fail("Add the client\u2019s name");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) fail("That email doesn\u2019t look right");
  const known = email && s.clients.find((x) => x.email === email);
  if (known) {
    if (phone && !known.phone) known.phone = phone;
    return known;
  }
  const n = {
    id: nextId(s.clients, "c"),
    name,
    email,
    phone,
    note: "",
    since: new Date(now).toISOString(),
  };
  s.clients.push(n);
  return n;
}
const key = () =>
  Array.from(globalThis.crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
function addBooking(s, p, now, price) {
  const sv = byId(s.services, p.serviceId) || fail("Pick a session");
  const t = when(p.start);
  if (t < now) fail("That time has already passed");
  if (clash(s, t, t + sv.minutes * MIN)) fail("That time is already taken");
  const c = findClient(s, p, now);
  const b = {
    id: nextId(s.bookings, "b"),
    clientId: c.id,
    serviceId: sv.id,
    service: sv.name,
    start: new Date(t).toISOString(),
    minutes: sv.minutes,
    price: price == null ? sv.price : price,
    status: "booked",
    payment: p.paid ? "paid" : "unpaid",
    paidAt: p.paid ? new Date(now).toISOString() : null,
    /* their own link for this session. Google and Zoom links are made after booking */
    link: (sv.platform === "other" && sv.joinLink) || "",
    group: sv.format === "group",
    createdAt: new Date(now).toISOString(),
  };
  s.bookings.push(b);
  return b;
}
const photo = (x, max) => {
  const v = String(x || "");
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) {
    if (v.length > (max || 700000)) fail("That picture is too big");
    return v;
  }
  return link(v);
};
const lines = (l, n, max) =>
  (Array.isArray(l) ? l : [])
    .map((x) => text(x, max))
    .filter(Boolean)
    .slice(0, n);
/* a readable address for each session: /page/first-consultation. Old addresses keep working after a rename. */
const slugOf = (v) =>
  v.name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || v.id;
export const slug = (l, v) => {
  const s = slugOf(v);
  return l.find((x) => slugOf(x) === s) === v ? s : s + "-" + v.id;
};
export const findSession = (l, k) =>
  l.find((v) => v.id === k) ||
  l.find((v) => slug(l, v) === k) ||
  l.find((v) => (v.old || []).includes(k));
const mailOf = (x) => {
  const v = text(x, 120);
  if (v && !/^\S+@\S+\.\S+$/.test(v)) fail("That email doesn\u2019t look right");
  return v;
};
/* a mobile number as WhatsApp wants it: country code first, digits only */
const mobile = (s, v) => {
  let d = text(v, 30).replace(/[^\d+]/g, "");
  d = d.startsWith("+")
    ? d.slice(1)
    : d.startsWith("00")
      ? d.slice(2)
      : d.startsWith("0") && s.account.timezone === "Europe/London"
        ? "44" + d.slice(1)
        : d;
  d = d.replace(/\D/g, "");
  if (d.length < 9 || d.length > 15 || d[0] === "0")
    fail("Add your mobile number for WhatsApp, with the country code if it isn\u2019t a UK one");
  return d;
};
const faqList = (l, n) =>
  (Array.isArray(l) ? l : [])
    .map((f) => ({ q: text(f.q, 120), a: text(f.a, 600) }))
    .filter((f) => f.q && f.a)
    .slice(0, n);
function move(s, b, v, now) {
  if (b.status !== "booked") fail("Only a booked session can be moved");
  const t = when(v);
  if (t < now) fail("That time has already passed");
  if (clash(s, t, t + b.minutes * MIN, b.id)) fail("That time is already taken");
  const from = b.start;
  b.start = new Date(t).toISOString();
  b.movedAt = new Date(now).toISOString();
  return from;
}
function pay(b, now) {
  if (b.payment !== "unpaid") fail("This one isn\u2019t waiting for payment");
  b.payment = "paid";
  b.paidAt = new Date(now).toISOString();
}

/* what the client sees after booking */
const booked = (s, b) => ({
  bookingId: b.id,
  service: b.service,
  start: b.start,
  minutes: b.minutes,
  price: b.price,
  paid: b.payment === "paid" && b.price > 0,
  paymentLink: "",
  meetingLink: b.link || s.account.meetingLink,
});
const actions = {
  ...billingActions,
  ...professionalActions,
  /* written by the server only */
  "event.log": (s, p, now) => {
    const l = s.auto.log,
      i = l.findIndex((x) => x.key === p.key),
      e = Object.assign(i < 0 ? { key: p.key, tries: 0 } : l[i], p, {
        at: new Date(now).toISOString(),
      });
    if (i < 0) l.unshift(e);
    l.length = Math.min(l.length, 1500);
  },
  "event.unlog": (s, p) => {
    s.auto.log = s.auto.log.filter((l) => l.key !== p.key);
  },
  "event.stat": (s, p) => {
    const d = (s.auto.stats[p.day] = s.auto.stats[p.day] || { v: 0, s: 0 });
    d.v += p.v || 0;
    d.s += p.s || 0;
    const k = Object.keys(s.auto.stats).sort();
    k.slice(0, Math.max(0, k.length - 800)).forEach((x) => delete s.auto.stats[x]);
  },
  "event.meet": (s, p) => {
    const b = booking(s, p.id);
    b.link = p.link == null ? b.link : text(p.link, 500);
    b.meet = p.meet;
  },
  "event.linked": (s, p, now) => {
    if (!Auto.LINKS.includes(p.name)) fail("Unknown connection");
    s.auto.links[p.name] = p.on
      ? {
          on: true,
          note: text(p.note, 120),
          wait: !!p.wait,
          pub: text(p.pub, 200),
          test: !!p.test,
        }
      : { on: false };
    const k =
      p.name === "make" || (p.name === "whatsapp" && p.on && !p.wait)
        ? p.name
        : ["google", "mail"].includes(p.name)
          ? "mail"
          : "";
    if (
      k &&
      p.on &&
      !(
        k === "mail" &&
        s.auto.since.mail &&
        Auto.mailBy(s.auto) &&
        s.auto.links[p.name === "google" ? "mail" : "google"]?.on
      )
    )
      s.auto.since[k] = now;
  },
  /* Done by the coach in the dashboard */
  addBooking: (s, p, now) => ({ bookingId: addBooking(s, p, now).id }),
  moveBooking: (s, p, now) => {
    move(s, booking(s, p.id), p.start, now);
  },
  cancelBooking: (s, p, now) => {
    const b = booking(s, p.id);
    if (b.status !== "booked") fail("This one is already closed");
    b.status = "cancelled";
    b.cancelledAt = new Date(now).toISOString();
  },
  noShow: (s, p, now) => {
    const b = booking(s, p.id);
    if (start(b) > now) fail("This session hasn\u2019t started yet");
    if (b.status === "cancelled") fail("This one was cancelled");
    b.status = p.on ? "no-show" : "booked";
  },
  markPaid: (s, p, now) => {
    pay(booking(s, p.id), now);
  },
  markRefunded: (s, p, now) => {
    const b = booking(s, p.id);
    if (b.payment !== "paid") fail("This one hasn\u2019t been paid");
    b.payment = "refunded";
    b.refundedAt = new Date(now).toISOString();
  },
  block: (s, p) => {
    const a = when(p.start),
      z = when(p.end);
    if (z <= a) fail("The end needs to be after the start");
    if (clash(s, a, z)) fail("Something is already in that time");
    s.hours.blocks.push({
      id: nextId(s.hours.blocks, "k"),
      start: new Date(a).toISOString(),
      end: new Date(z).toISOString(),
    });
  },
  unblock: (s, p) => {
    s.hours.blocks = s.hours.blocks.filter((k) => k.id !== p.id);
  },
  saveNote: (s, p) => {
    (byId(s.clients, p.id) || fail("That client no longer exists")).note = text(p.note, 4000);
  },
  read: (s, p) => {
    s.notifications.forEach((n) => {
      if (p.all || n.id === p.id) n.read = true;
    });
  },
  saveProfile: (s, p) => {
    const a = s.account,
      name = text(p.name, 80);
    if (!name) fail("Your name can\u2019t be empty");
    const next = {
      name,
      business: text(p.business, 80),
      email: text(p.email, 120),
      phone: text(p.phone, 30),
      meetingLink: link(p.meetingLink),
      paymentLink: link(p.paymentLink),
    };
    Object.assign(a, next);
  },
  saveServices: (s, p) => {
    if (!Array.isArray(p.services) || !p.services.length) fail("Keep at least one session");
    const list = [];
    p.services.forEach((v) => {
      const name = text(v.name, 80);
      if (!name) fail("Every session needs a name");
      const was = byId(s.services, v.id);
      const extra = {
        summary: text(v.summary, 140),
        detail: text(v.detail, 800),
        includes: lines(v.includes, 8, 100),
        image: photo(v.image, 500000),
        video: link(v.video),
        payLink: link(v.payLink),
        ...tagsOf(v),
        joinLink: link(v.joinLink),
        faqs: faqList(v.faqs, 4),
      };
      list.push(
        Object.assign(
          {
            id: byId(s.services, v.id) ? v.id : nextId(s.services.concat(list), "s"),
            name,
            minutes: num(v.minutes, 5, 480, "Length"),
            price: num(v.price, 0, 10000, "Price"),
            on: !!v.on,
          },
          extra,
          was && {
            old: [...new Set((was.old || []).concat(slug(s.services, was)))].slice(-8),
          },
        ),
      );
    });
    s.services = list;
  },
  saveHours: (s, p) => {
    const week = {};
    DAYS.forEach((d) => {
      const r = ((p.week || {})[d] || [])
        .map((x) => [x[0], x[1]])
        .sort((a, b) => (a[0] < b[0] ? -1 : 1));
      r.forEach((x, i) => {
        if (!isTime(x[0]) || !isTime(x[1]) || x[0] >= x[1])
          fail("Each finish time needs to be after its start time");
        if (i && x[0] < r[i - 1][1]) fail("Two sets of hours on the same day overlap");
      });
      week[d] = r;
    });
    const h = {
      week,
      gap: num(p.gap, 0, 120, "Gap"),
      noticeHours: num(p.noticeHours, 0, 336, "Notice"),
      aheadDays: num(p.aheadDays, 1, 365, "How far ahead"),
    };
    Object.assign(s.hours, h);
    s.account.takingBookings = !!p.takingBookings;
  },
  addTimeOff: (s, p) => {
    if (!isDay(p.from) || !isDay(p.to) || p.to < p.from) fail("Check the time off dates");
    s.hours.timeOff.push({
      id: nextId(s.hours.timeOff, "o"),
      from: p.from,
      to: p.to,
      label: text(p.label, 60) || "Time off",
    });
    s.hours.timeOff.sort((a, b) => (a.from < b.from ? -1 : 1));
  },
  removeTimeOff: (s, p) => {
    s.hours.timeOff = s.hours.timeOff.filter((o) => o.id !== p.id);
  },
  /* what happens by itself */
  saveRule: (s, p) => {
    const d = Auto.RULES.find((r) => r.k === p.k) || fail("Unknown step"),
      r = Object.assign({}, s.auto.rules[p.k]);
    if (p.on != null) r.on = !!p.on;
    ["subject", "body"].forEach((f) => {
      if (p[f] == null || !d[f]) return;
      const v = text(p[f], f === "body" ? 2000 : 140);
      if (!v) fail("This can\u2019t be empty");
      if (v === d[f]) delete r[f];
      else r[f] = v;
    });
    s.auto.rules[p.k] = r;
  },
  stopWhatsapp: (s, p) => {
    delete booking(s, p.id).wa;
  },
  savePayLink: (s, p) => {
    s.account.paymentLink = link(p.url);
  },
  saveMeetBy: (s, p) => {
    s.auto.meetBy = p.by === "zoom" ? "zoom" : "google";
  },
  saveInvoice: (s, p) => {
    const i = s.auto.invoice,
      kind = p.kind === "limited" ? "limited" : "sole",
      companyNo = text(p.companyNo, 12).toUpperCase().replace(/\s/g, ""),
      tax = p.tax === "VAT" ? "VAT" : "none",
      taxNo = tax === "VAT" ? vatNumber(p.taxNo) : text(p.taxNo, 30);
    if (tax === "VAT" && !taxNo) fail("Add your VAT number, or choose No");
    if (kind === "limited" && !text(p.legal)) fail("Add your registered company name");
    if (kind === "limited" && !/^(\d{8}|[A-Z]{2}\d{6})$/.test(companyNo))
      fail("A company number has 8 characters, such as 01234567 or SC123456");
    Object.assign(i, {
      on: !!p.on,
      kind,
      companyNo,
      registered: Auto.REGISTERED.includes(p.registered) ? p.registered : Auto.REGISTERED[0],
      legal: text(p.legal, 120),
      address: text(p.address, 300),
      tax,
      taxNo,
      rate: tax === "none" ? i.rate : num(p.rate, 0, 50, "Tax rate"),
      prefix: text(p.prefix, 12).replace(/[^\w-]/g, ""),
    });
  },
  makeInvoice: (s, p, now) => {
    const b = booking(s, p.id);
    if (b.payment !== "paid" || !b.price) fail("Only a paid session has an invoice");
    if (!b.invoice) Auto.invoiceFor(s, b, now, key());
  },
  saveCards: (s, p) => {
    KINDS.forEach((k) => {
      s.account.cards[k] = !!(p.cards || {})[k];
    });
  },

  savePage: (s, p) => {
    if (!Types.T[p.type]) fail("Pick a type of coach");
    const name = text(p.name, 80);
    if (!name) fail("Your name can\u2019t be empty");
    const o = p.offer || {},
      offer = {
        on: !!o.on,
        percent: 10,
        ends: isDay(o.ends) ? o.ends : "",
        code: text(o.code, 40),
      };
    if (offer.on) {
      offer.percent = Math.round(num(o.percent, 1, 90, "Discount"));
      if (!offer.ends) fail("Give the offer an end date");
    } else if (Number(o.percent) >= 1 && Number(o.percent) <= 90)
      offer.percent = Math.round(o.percent);
    const old = Types.fill(s.page).reviews,
      reviews = (p.reviews || [])
        .slice(0, 60)
        .map((r) => {
          const mine = r.id && old.find((x) => x.id === r.id && x.fromClient);
          if (mine) return Object.assign({}, mine, { hidden: !!r.hidden }); // a client's own words and stars can be hidden, not rewritten
          const v = {
            id: "",
            name: text(r.name, 60),
            stars: Math.min(5, Math.max(0, Math.round(Number(r.stars) || 0))),
            words: text(r.words, 400),
            video: link(r.video),
            serviceId: byId(s.services, r.serviceId) ? r.serviceId : "",
          };
          if (!v.name && (v.words || v.video)) fail("Add a name to each review");
          return v;
        })
        .filter((r) => r.fromClient || (r.name && (r.words || r.video)));
    old
      .filter((x) => x.fromClient && !reviews.some((r) => r.id === x.id))
      .forEach((x) => reviews.push(x));
    reviews.forEach((r) => {
      if (!r.id) r.id = nextId(reviews, "r");
    });
    s.account.name = name;
    s.page = Types.own({
      type: p.type,
      published: !!p.published,
      photo: photo(p.photo),
      photoPosition: /^\d{1,3}%$/.test(p.photoPosition) ? p.photoPosition : "50%",
      logo: photo(p.logo, 300000),
      brand: colour(p.brand),
      role: text(p.role, 60),
      experience: text(p.experience, 80),
      place: text(p.place, 80),
      languages: text(p.languages, 80),
      about: text(p.about, 320),
      line: text(p.line, 80),
      thanks: text(p.thanks, 160),
      whatsapp: !!p.whatsapp,
      layout: p.layout === "list" ? "list" : "grid",
      offer,
      faqs: faqList(p.faqs, 8),
      email: mailOf(p.email),
      address: text(p.address, 160),
      instagram: link(p.instagram),
      facebook: link(p.facebook),
      youtube: link(p.youtube),
      privacy: link(p.privacy),
      terms: link(p.terms),
      pains: lines(p.pains, 6, 120),
      gains: lines(p.gains, 6, 80),
      steps: faqList(p.steps, 4),
      sections: (Array.isArray(p.sections) ? p.sections : []).filter(
        (k, i, l) => Types.SECTIONS.includes(k) && l.indexOf(k) === i,
      ),
      arranged: true,
      hidden: (Array.isArray(p.hidden) ? p.hidden : []).filter((k) => Types.SECTIONS.includes(k)),
      reviews,
    });
  },
  reviewLink: (s, p) => {
    const b = booking(s, p.id);
    b.reviewKey = b.reviewKey || key();
    return { key: b.reviewKey };
  },

  /* Picking a time on the public page keeps it for 10 minutes, so the timer there is real. */
  "event.hold": (s, p, now) => {
    if (!s.page.published || !s.account.takingBookings) fail("New bookings are paused right now");
    const sv = s.services.find((v) => v.id === p.serviceId && v.on) || fail("Pick a session"),
      token = text(p.token, 40);
    if (token.length < 12) fail("Please reload the page and try again");
    const others = activeHolds(s, now, token);
    if (
      !isDay(p.day) ||
      p.day > addDays(dayOf(now, s.account.timezone), s.hours.aheadDays) ||
      !openTimes(s, p.day, sv.minutes, now + s.hours.noticeHours * 36e5, null, others).includes(
        p.time,
      )
    )
      fail("That time has just gone. Please pick another.");
    const t = toTs(p.day, p.time, s.account.timezone),
      until = now + 10 * MIN;
    s.hours.holds =
      others.length < 25
        ? others.concat({
            token,
            start: new Date(t).toISOString(),
            end: new Date(t + sv.minutes * MIN).toISOString(),
            until,
          })
        : others;
    return { until };
  },
  /* Card checkout, step 1: check everything, keep the time for 10 more minutes, and work out the price here, never in the browser. */
  "event.checkout": (s, p, now) => {
    const c = p.client || {},
      name = text(c.name, 80),
      email = text(c.email, 120).toLowerCase();
    if (!name) fail("Add your name");
    if (!/^\S+@\S+\.\S+$/.test(email)) fail("That email doesn\u2019t look right");
    const until = actions["event.hold"](s, p, now).until,
      sv = byId(s.services, p.serviceId) || fail("Pick a session"),
      price = priceOf(sv, offerOf(s, now));
    if (!(price > 0)) fail("This session is free");
    if (sv.pay === "offline") fail("This session is paid for directly, not online");
    return {
      until,
      amount: Math.round(price * 100),
      currency: s.account.currency.toLowerCase(),
      service: sv.name,
      start: new Date(toTs(p.day, p.time, s.account.timezone)).toISOString(),
      name,
      email,
      phone: text(c.phone, 30),
      wa: c.wa ? mobile(s, c.phone) : "",
    };
  },
  /* Step 2: the server calls this only after Stripe confirms the money. The same payment never books twice. */
  "event.paid": (s, p, now) => {
    const old = s.bookings.find((b) => b.stripeId === p.stripeId);
    if (old) return booked(s, old);
    if ((s.hours.refunded || []).includes(p.stripeId)) fail("taken");
    const sv = byId(s.services, p.serviceId) || fail("taken"),
      t = when(p.start);
    if (clash(s, t, t + sv.minutes * MIN)) fail("taken");
    const b = addBooking(
      s,
      {
        client: { name: p.name, email: p.email, phone: p.phone },
        serviceId: sv.id,
        start: Math.max(t, now),
        paid: true,
      },
      now,
      p.amount / 100,
    );
    b.start = new Date(t).toISOString();
    b.stripeId = p.stripeId;
    b.web = true;
    if (/^\d{9,15}$/.test(p.wa || "")) b.wa = p.wa;
    if (p.captureId) b.captureId = text(p.captureId, 60);
    s.hours.holds = (s.hours.holds || []).filter((h) => h.until > now && h.token !== p.token);
    notify(s, now, "booking", b, { start: b.start });
    return booked(s, b);
  },
  "event.refunded": (s, p) => {
    s.hours.refunded = (s.hours.refunded || []).concat(p.stripeId).slice(-200);
  },
  "event.review": (s, p, now) => {
    const b =
      (p.key && s.bookings.find((x) => x.reviewKey === p.key)) ||
      fail("This review link isn\u2019t valid");
    if (b.reviewed) fail("You\u2019ve already left a review. Thank you.");
    const stars = Math.round(num(p.stars, 1, 5, "Stars")),
      name = text(p.name, 40);
    if (!name) fail("Add your name");
    const page = Types.fill(s.page),
      r = {
        id: nextId(page.reviews, "r"),
        name,
        stars,
        words: text(p.words, 400),
        video: link(p.video),
        serviceId: b.serviceId,
        fromClient: true,
        hidden: false,
      };
    s.page.reviews = [r].concat(page.reviews);
    b.reviewed = true;
    notify(s, now, "review", b, { stars });
  },

  /* The booking form on the public page. Checks the coach's hours, notice and gaps again. */
  "event.book": (s, p, now) => {
    if (!s.page.published) fail("This page isn\u2019t open yet");
    if (!s.account.takingBookings) fail("New bookings are paused right now");
    const sv = s.services.find((v) => v.id === p.serviceId && v.on) || fail("Pick a session");
    const c = p.client || {};
    if (!text(c.email)) fail("Add your email");
    const wa = c.wa ? mobile(s, c.phone) : "";
    const last = addDays(dayOf(now, s.account.timezone), s.hours.aheadDays);
    if (
      !isDay(p.day) ||
      p.day > last ||
      !openTimes(
        s,
        p.day,
        sv.minutes,
        now + s.hours.noticeHours * 36e5,
        null,
        activeHolds(s, now, p.token),
      ).includes(p.time)
    )
      fail("That time has just gone. Please pick another.");
    const b = addBooking(
      s,
      {
        client: c,
        serviceId: sv.id,
        start: toTs(p.day, p.time, s.account.timezone),
        paid: false,
      },
      now,
      priceOf(sv, offerOf(s, now)),
    );
    b.web = true;
    if (wa) b.wa = wa;
    s.hours.holds = (s.hours.holds || []).filter((h) => h.until > now && h.token !== p.token);
    const offer = offerOf(s, now);
    let to = sv.payLink || s.account.paymentLink; // Stripe fills in its own discount code from this
    if (to && offer && offer.code && /^https:\/\/buy\.stripe\.com\//.test(to))
      to +=
        (to.includes("?") ? "&" : "?") + "prefilled_promo_code=" + encodeURIComponent(offer.code);
    notify(s, now, "booking", b, { start: b.start });
    return Object.assign(booked(s, b), { paymentLink: b.price && sv.pay !== "offline" ? to : "" });
  },
  "event.soon": (s, _p, now) =>
    startingSoon(s, now).forEach((b) => notify(s, now, "soon", b, { start: b.start })),
  /* Sent by the coach's page, Make.com or a payment webhook. These create notifications. */
  "event.booking": (s, p, now) => {
    if (!s.account.takingBookings) fail("This coach isn\u2019t taking bookings right now");
    const b = addBooking(
      s,
      {
        client: p.client,
        serviceId: p.serviceId,
        start: p.start,
        paid: p.paid === true,
      },
      now,
    );
    notify(s, now, "booking", b, { start: b.start });
    return { bookingId: b.id };
  },
  "event.payment": (s, p, now) => {
    const b = booking(s, p.bookingId);
    pay(b, now);
    notify(s, now, "payment", b);
  },
  "event.move": (s, p, now) => {
    const b = booking(s, p.bookingId),
      from = move(s, b, p.start, now);
    notify(s, now, "moved", b, { from, start: b.start });
  },
  "event.cancel": (s, p, now) => {
    const b = booking(s, p.bookingId);
    if (b.status !== "booked") fail("This one is already closed");
    b.status = "cancelled";
    b.cancelledAt = new Date(now).toISOString();
    notify(s, now, "cancelled", b, { start: b.start });
  },
};

/* Changes a copy, so a refused change never leaves half of itself behind. */
export function apply(state, action, payload, now) {
  if (!Object.prototype.hasOwnProperty.call(actions, action)) fail("Unknown action");
  const s = JSON.parse(JSON.stringify(state));
  s.auto = Auto.fill(s.auto);
  const paid = new Set(state.bookings.filter((b) => b.payment === "paid").map((b) => b.id)),
    back = new Set(state.bookings.filter((b) => b.payment === "refunded").map((b) => b.id));
  const result = actions[action](s, payload || {}, now) || {};
  /* every new payment gets an invoice, every refund a credit note */
  if (s.auto.invoice.on)
    s.bookings.forEach((b) => {
      if (b.price > 0 && !b.invoice && b.payment === "paid" && !paid.has(b.id))
        Auto.invoiceFor(s, b, now, key());
      if (b.invoice && !b.credit && b.payment === "refunded" && !back.has(b.id))
        Auto.creditFor(s, b, now);
    });
  return { state: s, result };
}
/** Booked sessions that start within 10 minutes and have no notice about it yet. */
export const startingSoon = (s, now) =>
  s.bookings.filter((b) => {
    const left = start(b) - now;
    if (b.status !== "booked" || left <= 0 || left > 10 * MIN) return false;
    return !s.notifications.some(
      (n) => n.type === "soon" && n.bookingId === b.id && n.start === b.start,
    );
  });
