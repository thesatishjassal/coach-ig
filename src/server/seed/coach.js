/** Sample records for a coach, dated around today, or an empty start for a real one. */
import crypto from "node:crypto";
import * as Auto from "@/lib/domain/automation";
import { PLAN } from "@/lib/company";
import * as S from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";

/** The same invoice address in every copy of the sample. A real invoice gets a random one. */
const invoiceKey = (booking) =>
  crypto
    .createHash("sha256")
    .update(`${booking.start} ${booking.clientId}`)
    .digest("hex")
    .slice(0, 24);

export function sampleCoach(now, empty = false) {
  const tz = "Europe/London",
    today = S.dayOf(now, tz),
    year = +today.slice(0, 4);
  const iso = (t) => new Date(t).toISOString(),
    at = (d, t) => S.toTs(d, t, tz);
  const services = [
    {
      id: "s1",
      name: "First consultation",
      image:
        "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1200",
      video: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      minutes: 60,
      price: 75,
      on: true,
      summary: "You\u2019re tired of starting again every Monday.",
      detail:
        "We go through how you eat now, what gets in the way and what you\u2019d like to change. You leave with a simple plan for your first week.",
      includes: [
        "60 minutes one to one on video",
        "A look at your usual week and meals",
        "Your first week of meals, planned together",
        "A written summary by email",
      ],
      payLink: "",
      faqs: [
        {
          q: "What should I bring?",
          a: "A rough idea of what you ate this week is plenty. No need to weigh or track anything.",
        },
      ],
    },
    {
      id: "s2",
      name: "Follow-up",
      image:
        "https://images.pexels.com/photos/1640774/pexels-photo-1640774.jpeg?auto=compress&cs=tinysrgb&w=1200",
      video: "",
      minutes: 45,
      price: 55,
      on: true,
      summary: "It\u2019s going well, and you want to keep it that way.",
      detail:
        "We look at how the last few weeks went, fix what didn\u2019t work and set the next small steps.",
      includes: [
        "45 minutes one to one on video",
        "A review of your last plan",
        "Updated meals and next steps",
      ],
      payLink: "",
      faqs: [],
    },
    {
      id: "s3",
      name: "Quick check-in",
      image:
        "https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg?auto=compress&cs=tinysrgb&w=1200",
      video: "",
      minutes: 20,
      price: 25,
      on: true,
      summary: "You\u2019ve hit a wobble and need a quick word.",
      detail: "Bring one thing you\u2019re stuck on and we\u2019ll sort it out together.",
      includes: ["20 minutes one to one on video", "A clear answer and one next step"],
      payLink: "",
      faqs: [],
    },
  ];
  const day9 = [["09:00", "17:30"]];
  const hours = {
    week: {
      mon: day9,
      tue: day9,
      wed: [
        ["09:00", "12:30"],
        ["14:00", "19:00"],
      ],
      thu: day9,
      fri: [["09:00", "15:00"]],
      sat: [],
      sun: [],
    },
    gap: 15,
    noticeHours: 12,
    aheadDays: 60,
    holds: [],
    timeOff: empty
      ? []
      : [{ id: "o1", from: year + "-12-25", to: year + "-12-28", label: "Christmas break" }],
    blocks: [],
  };
  const account = {
    name: empty ? "Your name" : "Hannah Whitlock",
    business: empty ? "" : "Whitlock Nutrition",
    email: empty ? "" : "hannah@example.com",
    phone: empty ? "" : "07700 900100",
    timezone: tz,
    currency: "GBP",
    takingBookings: true,
    meetingLink: empty ? "" : "https://meet.google.com/abc-defg-hij",
    paymentLink: empty ? "" : "https://buy.stripe.com/example",
    cards: { booking: true, payment: true, moved: true, cancelled: true, soon: true, review: true },
  };
  if (empty)
    services.forEach((v) => {
      v.image = "";
      v.video = "";
    }); // the coach's own photos go here
  if (empty)
    return {
      account,
      services,
      hours,
      clients: [],
      bookings: [],
      notifications: [],
      page: Types.blank("nutrition"),
      auto: Auto.blank(),
    };

  /* three made-up months with Falcoon */
  const first = (back) => {
    const d = new Date(Date.UTC(year, +today.slice(5, 7) - 1 - back, 1));
    return d.toISOString().slice(0, 10);
  };
  account.billing = {
    cycle: "month",
    method: { kind: "card", brand: "Visa", last4: "4242", expires: `08/${(year + 3) % 100}` },
    renews: first(-1),
    receipts: [0, 1, 2].map((back) => ({
      no: `FAL-${String(9 - back).padStart(4, "0")}`,
      at: first(back),
      to: S.addDays(first(back - 1), -1),
      cycle: "month",
      total: PLAN.price,
      paidBy: "Visa ending 4242",
    })),
  };
  account.pro = {
    qualification: "Sample qualification",
    insurer: "Sample Insurance",
    insuredUntil: S.addDays(today, 200),
    firstAidUntil: S.addDays(today, 300),
    show: true,
  };

  /* Marked as samples on purpose: a coach's page should only ever show real clients' words. */
  const sampleReviews = [
    {
      id: "r1",
      serviceId: "s1",
      name: "Sample client",
      stars: 5,
      words:
        "This is a sample review. A real client\u2019s own words show here, in a sentence or two.",
      video: "",
    },
    {
      id: "r2",
      serviceId: "s1",
      name: "Sample client",
      stars: 5,
      words: "",
      video: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    },
    {
      id: "r3",
      serviceId: "s2",
      name: "Sample client",
      stars: 4,
      words:
        "Another sample. Send clients a review link after a session and what they write appears here.",
      video: "",
    },
  ];
  const page = Object.assign(Types.blank("nutrition"), {
    published: true,
    experience: "8 years of coaching",
    place: "Leeds, and online across the UK",
    languages: "English",
    whatsapp: true,
    email: "hello@example.com",
    instagram: "https://www.instagram.com/",
    brand: "#7a5a22",
    reviews: sampleReviews,
    photo:
      "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=700",
    about:
      "I spent years going round in circles with diets. Now I help busy people eat well with food they enjoy, in the week they really have. No guilt, no strict rules.",
    offer: { on: true, percent: 20, ends: S.addDays(today, 5), code: "" },
  });

  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const names = [
    "Maya Reid",
    "Priya Shah",
    "Tom Ellery",
    "Grace Adeyemi",
    "Callum Frost",
    "Ellie Marsden",
    "Owen Price",
    "Sofia Lindqvist",
    "James Okoro",
    "Beth Harcourt",
    "Zara Hussain",
    "Daniel Croft",
    "Niamh Doyle",
    "Louise Pemberton",
    "Arjun Mehta",
    "Kate Winslade",
  ];
  const notes = {
    c2: "Prefers mornings. Training for the Leeds half marathon.",
    c4: "Vegetarian. Likes the plan as a short list, not a table.",
  };
  const clients = names.map((n, i) => ({
    id: "c" + (i + 1),
    name: n,
    email: n.toLowerCase().replace(" ", ".") + "@example.com",
    phone: "07700 900" + (111 + i * 7),
    note: notes["c" + (i + 1)] || "",
    since: null,
  }));
  const bookings = [],
    seen = {},
    busy = [];
  const closed = (d) => S.isOff({ hours }, d) || d.slice(5) === "01-01";
  const add = (ci, si, day, time, o) => {
    const sv = services[si],
      t = at(day, time),
      made = Math.min(t - (2 + Math.floor(rnd() * 6)) * S.DAY, now - (1 + rnd() * 5) * S.DAY);
    if (busy.some(([a, z]) => t < z && t + sv.minutes * S.MIN > a)) return null;
    busy.push([t, t + sv.minutes * S.MIN]);
    const b = Object.assign(
      {
        id: "",
        clientId: "c" + ci,
        serviceId: sv.id,
        service: sv.name,
        start: iso(t),
        minutes: sv.minutes,
        price: sv.price,
        status: "booked",
        payment: "paid",
        paidAt: iso(made),
        link: "",
        createdAt: iso(made),
      },
      o,
    );
    if (b.payment === "unpaid") b.paidAt = null;
    bookings.push(b);
    return b;
  };
  /* the last 11 months */
  for (let back = 335; back >= 1; back--) {
    const day = S.addDays(today, -back),
      wd = S.weekday(day);
    if (wd > 4 || closed(day)) continue;
    const grow = 0.32 + ((335 - back) / 335) * 0.5;
    ["09:30", "11:00", "14:15", "16:00"].forEach((time) => {
      if (wd === 4 && time > "13:59") return;
      if (rnd() > grow * 0.62) return;
      const pool = Math.min(16, 5 + Math.floor((335 - back) / 28)),
        ci = 1 + Math.floor(rnd() * pool),
        first = !seen[ci],
        q = rnd();
      seen[ci] = true;
      const b = add(ci, first ? 0 : rnd() < 0.72 ? 1 : 2, day, time);
      if (!b) return;
      if (q < 0.04) b.status = "no-show";
      else if (q < 0.08) {
        b.status = "cancelled";
        b.payment = "refunded";
        b.refundedAt = b.start;
      }
    });
  }
  /* today and the next two working weeks */
  add(1, 1, today, "09:30");
  add(9, 0, today, "11:00");
  add(2, 1, today, "14:00");
  add(6, 2, today, "16:15", { payment: "unpaid" });
  const next = [];
  for (let i = 1; next.length < 9; i++) {
    const d = S.addDays(today, i);
    if (S.weekday(d) < 5 && !closed(d)) next.push(d);
  }
  [
    [4, 1, 0, "09:30"],
    [12, 1, 0, "11:00"],
    [16, 0, 0, "14:30"],
    [5, 2, 1, "10:00"],
    [8, 1, 1, "14:15"],
    [13, 1, 2, "09:00", 1],
    [3, 1, 2, "11:15"],
    [11, 0, 3, "14:00"],
    [7, 1, 4, "09:30"],
    [15, 1, 5, "10:15"],
    [10, 2, 5, "14:00"],
    [14, 1, 7, "09:15"],
    [1, 1, 8, "09:30"],
  ].forEach(([c, s, d, t, un]) => add(c, s, next[d], t, un ? { payment: "unpaid" } : {}));
  const off = add(10, 1, next[1], "11:30", { status: "cancelled" });
  bookings
    .sort((a, b) => (a.start < b.start ? -1 : 1))
    .forEach((b, i) => {
      b.id = "b" + (i + 1);
    });
  clients.forEach((c) => {
    const l = bookings.filter((b) => b.clientId === c.id);
    c.since = l.length ? l.map((b) => b.createdAt).sort()[0] : iso(now);
  });

  /* what happened recently */
  const notifications = [],
    coming = bookings.filter((b) => S.start(b) > now && b.status === "booked");
  const note = (type, b, t, o) => {
    if (b)
      notifications.push(
        Object.assign(
          {
            id: "",
            type,
            bookingId: b.id,
            clientId: b.clientId,
            at: iso(t),
            read: t < now - 6 * 36e5,
            start: b.start,
          },
          o,
        ),
      );
  };
  const find = (c) => coming.find((b) => b.clientId === "c" + c);
  const recent = (c, ago) => {
    const b = find(c);
    if (b) {
      b.createdAt = iso(now - ago);
      if (b.payment === "paid") b.paidAt = b.createdAt;
      note("booking", b, now - ago);
    }
  };
  recent(16, 12 * S.MIN);
  recent(13, 96 * S.MIN);
  note("cancelled", off, now - 3.4 * 36e5);
  recent(11, 20 * 36e5);
  recent(5, 27 * 36e5);
  const mv = find(8);
  if (mv) note("moved", mv, now - 30 * 36e5, { from: iso(S.start(mv) - 36e5) });
  recent(3, 50 * 36e5);
  recent(7, 71 * 36e5);
  const pd = find(12);
  if (pd) {
    pd.paidAt = iso(now - 75 * 36e5);
    note("payment", pd, now - 75 * 36e5);
  }
  recent(15, 98 * 36e5);
  notifications
    .sort((a, b) => (a.at < b.at ? -1 : 1))
    .forEach((n, i) => {
      n.id = "n" + (i + 1);
    });
  notifications.reverse();
  clients.forEach((c) => {
    const l = bookings.filter((b) => b.clientId === c.id);
    if (l.length) c.since = l.map((b) => b.createdAt).sort()[0];
  });
  /* invoices for every payment, and sample visit counts for the report */
  const auto = Auto.blank();
  Object.assign(auto.invoice, { address: "1 Sample Street\nLeeds" });
  const all = {
    account,
    services,
    hours,
    clients,
    bookings,
    notifications,
    page,
    auto,
  };
  bookings
    .filter((b) => b.paidAt && b.price > 0)
    .sort((a, b) => ((a.paidAt || "") < (b.paidAt || "") ? -1 : 1))
    .forEach((b) => {
      b.web = true;
      Auto.invoiceFor(all, b, Date.parse(b.paidAt || ""), invoiceKey(b));
      if (b.payment === "refunded") Auto.creditFor(all, b, Date.parse(b.refundedAt || ""));
    });
  bookings.forEach((b) => {
    b.web = true;
  });
  for (let i = 0; i < 400; i++) {
    const d = S.addDays(today, -i),
      made = bookings.filter((b) => S.dayOf(Date.parse(b.createdAt), tz) === d).length,
      v = 16 + ((i * 37) % 19) + made * 6;
    auto.stats[d] = i ? { v, s: made * 2 + (i % 3) } : { v: 9, s: Math.max(3, made + 1) };
  }
  return all;
}
