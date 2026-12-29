/**
 * Falcoon admin: the rules for coaches, approvals and fees.
 * data/admin.json holds every coach. The one marked "here" is the first coach: their name, clients
 * and sales come from their own files, and switching them off closes their page.
 */
import * as S from "./booking";
import { fail } from "./errors";
import * as Types from "./page-content";

export const TZ = "Europe/London";
export const STEPS = [
  ["meeting", "Meeting held"],
  ["page", "Landing page built and checked"],
  ["payments", "Payments connected"],
  ["domain", "Web address ready"],
];
const text = (v, n) =>
  String(v == null ? "" : v)
    .trim()
    .slice(0, n || 120);
const iso = (t) => new Date(t).toISOString();
export const month = (t) => S.dayOf(typeof t === "number" ? t : Date.parse(t), TZ).slice(0, 7);
export const blank = (now) => ({
  coaches: [
    {
      id: "k1",
      here: true,
      status: "live",
      fee: 0,
      joined: iso(now || Date.now()),
      liveAt: iso(now || Date.now()),
      steps: {},
      answers: {},
      note: "",
      why: "",
    },
  ],
  sales: [],
  fees: [],
  log: [],
});
const get = (a, id) =>
  a.coaches.find((c) => c.id === id) || fail("That coach isn\u2019t here any more");
const nextId = (l, p) => p + (Math.max(0, ...l.map((x) => +x.id.slice(1) || 0)) + 1);
export const shut = (a) => {
  const c = a.coaches.find((x) => x.here);
  return !!c && (c.status === "off" || c.status === "declined");
};

/* one list of coaches, clients and sales, whoever they belong to. Private client notes are left out. */
export function join(a, s) {
  const out = {
    coaches: [],
    fees: a.fees,
    log: a.log,
    sales: a.sales.slice(),
    clients: [],
  };
  out.coaches = a.coaches.map((c) => {
    if (!c.here || !s) return Object.assign({}, c);
    const p = Types.fill(s.page),
      l = s.auto.links || {},
      on = (k) => !!l[k]?.on;
    s.bookings
      .filter((b) => b.price > 0 && !(b.payment === "unpaid" && b.status === "cancelled"))
      .forEach((b) => {
        const x = S.byId(s.clients, b.clientId);
        out.sales.push({
          id: b.id,
          coachId: c.id,
          client: x?.name || "Removed client",
          email: x?.email || "",
          what: b.service,
          amount: b.price,
          status: b.payment,
          at: b.paidAt || b.createdAt,
        });
      });
    return Object.assign({}, c, {
      name: s.account.name,
      business: s.account.business,
      email: s.account.email,
      phone: s.account.phone,
      type: p.type,
      place: p.place,
      photo: p.photo && !p.photo.startsWith("data:") ? p.photo : p.photo ? "/admin/photo" : "",
      pageOn: s.page.published,
      taking: s.account.takingBookings,
      pays: ["stripe", "paypal"]
        .filter(on)
        .map((k) => ({ stripe: "Stripe", paypal: "PayPal" })[k])
        .concat(s.account.paymentLink && !on("stripe") && !on("paypal") ? "Payment link" : []),
      meets: on("google")
        ? "Google Meet"
        : on("zoom")
          ? "Zoom"
          : s.account.meetingLink
            ? "Own link"
            : "",
    });
  });
  const by = {};
  const row = (coachId, name, email, phone, since) => {
    const k = coachId + "|" + (email || name).toLowerCase();
    return (
      by[k] ||
      (by[k] = {
        coachId,
        name,
        email,
        phone: phone || "",
        since: since || "",
        sessions: 0,
        spent: 0,
        last: "",
      })
    );
  };
  const here = a.coaches.find((c) => c.here);
  if (s && here)
    s.clients.forEach((x) => {
      const r = row(here.id, x.name, x.email, x.phone, x.since);
      s.bookings
        .filter((b) => b.clientId === x.id)
        .forEach((b) => {
          if (b.payment === "paid") r.spent += b.price;
          if (b.status === "cancelled") return;
          r.sessions++;
          if (b.start > r.last) r.last = b.start;
        });
    });
  a.sales.forEach((x) => {
    const r = row(x.coachId, x.client, x.email, x.phone);
    if (!r.since || x.at < r.since) r.since = x.at;
    if (x.status !== "refunded") r.sessions++;
    if (x.status === "paid") r.spent += x.amount;
    if (x.at > r.last) r.last = x.at;
  });
  out.clients = Object.values(by);
  return out;
}

/* a fee is due once a month for each live coach, on the day of the month they went live. Nothing is charged by itself. */
export function sweep(a, now) {
  let n = 0;
  a.coaches.forEach((c) => {
    if (
      c.status !== "live" ||
      !(c.fee > 0) ||
      a.fees.some((f) => f.coachId === c.id && month(f.at) === month(now)) ||
      +S.dayOf(now, TZ).slice(8) < Math.min(28, +S.dayOf(Date.parse(c.liveAt), TZ).slice(8))
    )
      return;
    a.fees.push({
      id: nextId(a.fees, "f"),
      coachId: c.id,
      amount: c.fee,
      status: "due",
      at: iso(now),
      paidAt: "",
    });
    n++;
  });
  return n;
}

const details = (p) => {
  const name = text(p.name, 80),
    email = text(p.email, 120),
    fee = Number(p.fee);
  if (!name) fail("Add their name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Check the email address");
  if (!(fee >= 0 && fee <= 10000)) fail("Check the monthly fee");
  return {
    name,
    business: text(p.business),
    email,
    phone: text(p.phone, 30),
    type: Types.T[p.type] ? p.type : "nutrition",
    place: text(p.place),
    fee: Math.round(fee * 100) / 100,
  };
};
const actions = {
  approve: (a, p, now) => {
    const c = get(a, p.id);
    if (!["new", "declined"].includes(c.status)) fail("This coach is already approved");
    c.status = c.liveAt ? "live" : "setup";
    c.approvedAt = iso(now);
    c.why = "";
    return ["Approved", c];
  },
  decline: (a, p) => {
    const c = get(a, p.id);
    if (c.status !== "new") fail("Only new applications can be declined");
    c.status = "declined";
    c.why = text(p.why, 300);
    return ["Declined", c];
  },
  step: (a, p) => {
    const c = get(a, p.id);
    if (!STEPS.some((x) => x[0] === p.k)) fail("Unknown step");
    c.steps = Object.assign({}, c.steps, { [p.k]: !!p.on });
    return null;
  },
  golive: (a, p, now) => {
    const c = get(a, p.id);
    if (c.status !== "setup") fail("This coach isn\u2019t being set up");
    const left = STEPS.filter((x) => !(c.steps || {})[x[0]]);
    if (left.length) fail("Still to do: " + left.map((x) => x[1].toLowerCase()).join(", "));
    c.status = "live";
    c.liveAt = iso(now);
    return ["Put live", c];
  },
  off: (a, p) => {
    const c = get(a, p.id);
    if (c.status !== "live") fail("This coach isn\u2019t live");
    c.status = "off";
    c.why = text(p.why, 300);
    return ["Switched off", c];
  },
  on: (a, p) => {
    const c = get(a, p.id);
    if (c.status !== "off") fail("This coach isn\u2019t switched off");
    c.status = "live";
    c.why = "";
    return ["Switched on", c];
  },
  add: (a, p, now) => {
    const d = details(p);
    if (a.coaches.some((c) => (c.email || "").toLowerCase() === d.email.toLowerCase()))
      fail("A coach with this email is already here");
    const c = Object.assign(
      {
        id: nextId(a.coaches, "k"),
        status: "setup",
        joined: iso(now),
        approvedAt: iso(now),
        liveAt: "",
        steps: {},
        answers: {},
        note: "",
        why: "",
        photo: "",
        pays: [],
        meets: "",
      },
      d,
    );
    a.coaches.push(c);
    return ["Added", c, { id: c.id }];
  },
  edit: (a, p) => {
    const c = get(a, p.id);
    if (c.here) {
      const f = Number(p.fee);
      if (!(f >= 0 && f <= 10000)) fail("Check the monthly fee");
      c.fee = Math.round(f * 100) / 100;
    } else Object.assign(c, details(p));
    return ["Details changed", c];
  },
  note: (a, p) => {
    get(a, p.id).note = text(p.note, 2000);
    return null;
  },
  feePaid: (a, p, now) => {
    const f = a.fees.find((x) => x.id === p.id) || fail("That fee isn\u2019t here any more");
    if (f.status === "paid") fail("This is already paid");
    f.status = "paid";
    f.paidAt = iso(now);
    return ["Fee marked paid", get(a, f.coachId)];
  },
};
export function apply(state, action, payload, now, name) {
  if (!Object.prototype.hasOwnProperty.call(actions, action)) fail("Unknown action");
  const a = JSON.parse(JSON.stringify(state)),
    r = actions[action](a, payload || {}, now);
  if (r)
    a.log = [
      {
        at: iso(now),
        what: r[0],
        coachId: r[1].id,
        name: r[1].name || name || "",
        why: r[1].why || "",
      },
    ]
      .concat(a.log)
      .slice(0, 500);
  sweep(a, now);
  return { state: a, result: (r && r[2]) || {} };
}
