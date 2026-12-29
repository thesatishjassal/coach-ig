/** Sample coaches for the admin dashboard. Everyone here is made up. */
import { PLAN } from "@/lib/company";
import * as Adm from "@/lib/domain/admin";
import * as S from "@/lib/domain/booking";

export function sampleAdmin(now) {
  const iso = (t) => new Date(t).toISOString(),
    D = S.DAY,
    today = S.dayOf(now, Adm.TZ);
  let r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const pic = (n) =>
    "https://images.pexels.com/photos/" +
    n +
    "/pexels-photo-" +
    n +
    ".jpeg?auto=compress&cs=tinysrgb&w=700";
  const done = { meeting: true, page: true, payments: true, domain: true };
  const mk = (id, name, business, type, place, photo, status, days, o) =>
    Object.assign(
      {
        id,
        sample: true,
        name,
        business,
        type,
        place,
        photo: photo ? pic(photo) : "",
        status,
        fee: PLAN.price,
        email: name.toLowerCase().replace(/^dr /, "").replace(" ", ".") + "@example.com",
        phone: "07700 900" + (300 + +id.slice(1) * 11),
        joined: iso(now - days * D),
        approvedAt: status === "new" ? "" : iso(now - days * D + D),
        liveAt: ["live", "off"].includes(status) ? iso(now - (days - 5) * D) : "",
        steps: ["live", "off"].includes(status) ? done : {},
        answers: {},
        pays: [],
        meets: "",
        note: "",
        why: "",
      },
      o,
    );
  const a = Adm.blank(now);
  Object.assign(a.coaches[0], {
    fee: PLAN.price,
    joined: iso(now - 340 * D),
    liveAt: iso(now - 336 * D),
    steps: done,
  });
  a.coaches.push(
    mk("k2", "Marcus Vale", "Vale Strength", "training", "Manchester", 2379004, "live", 300, {
      pays: ["Stripe"],
      meets: "Zoom",
    }),
    mk("k3", "Elin Hartley", "Hartley Yoga", "yoga", "Bristol", 3822906, "live", 214, {
      pays: ["Stripe", "PayPal"],
      meets: "Google Meet",
    }),
    mk("k4", "Daniel Ashby", "Ashby Counselling", "counselling", "York", 220453, "live", 168, {
      pays: ["PayPal"],
      meets: "Google Meet",
    }),
    mk("k5", "Claire Rowntree", "Rowntree Coaching", "life", "Edinburgh", 3756679, "live", 120, {
      pays: ["Stripe"],
      meets: "Google Meet",
      note: "Wants to add a six-week programme in spring.",
    }),
    mk("k6", "Isla Merrick", "Merrick Physio", "physio", "Cardiff", 0, "live", 41, {
      pays: [],
      meets: "Zoom",
    }),
    mk("k7", "Rhys Calder", "Calder Fitness", "training", "Glasgow", 0, "off", 150, {
      pays: ["Stripe"],
      meets: "Zoom",
      why: "Asked for a break until February",
    }),
    mk("k8", "Joanna Peel", "Peel Nutrition", "nutrition", "Norwich", 0, "setup", 4, {
      steps: { meeting: true, page: true },
      answers: {
        offer: "First consultation, 60 minutes, \u00a365",
        page: "Long sales page",
        assets: "Photo and logo sent",
        payments: "Stripe",
        domain: "Has one: peelnutrition.example",
      },
    }),
    mk("k9", "Amira Solanki", "Solanki Yoga", "yoga", "Leicester", 0, "new", 1, {
      joined: iso(now - 3 * 36e5),
      answers: {
        offer: "Private yoga session, 45 minutes, \u00a340",
        page: "Video sales page",
        assets: "Photo and a 2 minute video",
        payments: "PayPal",
        domain: "Needs one",
      },
    }),
    mk("k10", "Tom Birkett", "", "life", "Newcastle", 0, "new", 2, {
      joined: iso(now - 26 * 36e5),
      answers: {
        offer: "Career call, 30 minutes, \u00a350",
        page: "Long sales page",
        assets: "Photo only",
        payments: "Stripe",
        domain: "Has one: tombirkett.example",
      },
    }),
  );
  const F =
      "Aisha Ben Chloe Dev Emma Finn Georgia Harry Imogen Jack Keira Liam Mia Noah Olive Paul Rosie Sam Tara Will".split(
        " ",
      ),
    L =
      "Barker Chowdhury Dunn Ellis Fairley Grant Hughes Iqbal Jarvis Kaur Lowe Mercer Nash Osborne Patel Quinn Rowe Sutton Turner Wade".split(
        " ",
      );
  const offer = {
    k2: ["Training session", 45, 0.5],
    k3: ["Private yoga", 40, 0.42],
    k4: ["Counselling session", 60, 0.5],
    k5: ["Coaching call", 70, 0.3],
    k6: ["Physio assessment", 55, 0.22],
    k7: ["Training session", 38, 0.2],
  };
  let id = 0;
  Object.keys(offer).forEach((k, ki) => {
    const c = a.coaches.find((x) => x.id === k),
      [what, amount, rate] = offer[k],
      age = Math.round((now - Date.parse(c.liveAt)) / D),
      stop = k === "k7" ? 24 : 0;
    for (let back = age; back >= stop; back--) {
      const day = S.addDays(today, -back);
      if (S.weekday(day) > 5) continue;
      for (let j = 0; j < 2; j++) {
        if (rnd() > rate * (0.45 + (0.75 * (age - back)) / Math.max(60, age))) continue;
        const n = Math.floor(rnd() * Math.min(18, 4 + (age - back) / 14)),
          name = F[(n * 7 + ki * 3) % 20] + " " + L[(n * 3 + ki * 5) % 20],
          t = Math.min(S.toTs(day, ["09:12", "18:40"][j], Adm.TZ), now - 6e5),
          q = rnd();
        a.sales.push({
          id: "s" + ++id,
          coachId: k,
          client: name,
          email: name.toLowerCase().replace(" ", ".") + "@example.com",
          what,
          amount,
          status: q < 0.035 ? "refunded" : q > 0.985 && back < 20 ? "unpaid" : "paid",
          at: iso(t),
        });
      }
    }
  });
  /* a monthly fee for every month each coach has been live */
  a.coaches
    .filter((c) => c.liveAt)
    .forEach((c) => {
      let t = Date.parse(c.liveAt);
      const end = c.status === "off" ? now - 24 * D : now;
      for (; t <= end;) {
        const d = S.dayOf(t, Adm.TZ),
          late = c.id === "k6" && now - t < 32 * D;
        a.fees.push({
          id: "f" + (a.fees.length + 1),
          coachId: c.id,
          amount: c.fee,
          status: late ? "due" : "paid",
          at: iso(t),
          paidAt: late ? "" : iso(Math.min(now, t + 36e5)),
        });
        const m = +d.slice(0, 4) * 12 + +d.slice(5, 7);
        t = S.toTs(
          Math.floor(m / 12) +
            "-" +
            String((m % 12) + 1).padStart(2, "0") +
            "-" +
            String(Math.min(28, +d.slice(8))).padStart(2, "0"),
          "10:00",
          Adm.TZ,
        );
      }
    });
  const say = (what, k, days, why) => {
    const c = a.coaches.find((x) => x.id === k);
    if (!c) return;
    a.log.push({ at: iso(now - days * D), what, coachId: k, name: c.name || "", why: why || "" });
  };
  say("Approved", "k8", 3);
  say("Switched off", "k7", 23, "Asked for a break until February");
  say("Put live", "k6", 36);
  say("Approved", "k6", 40);
  Adm.sweep(a, now);
  return a;
}
