import { describe, expect, it } from "vitest";
import { sampleCoach } from "@/server/seed/coach";
import { fill } from "./page-content";
import { apply, dayOf, openTimes, publicView, timeOf, toTs } from "./booking";

const now = Date.parse("2027-01-05T09:00:00Z");
const tz = "Europe/London";
const client = { name: "Ana Reyes", email: "ana@example.com", phone: "" };

/** An empty coach with their page on, and the first free time for their first session. */
function openCoach() {
  const state = sampleCoach(now, true);
  state.page.published = true;
  const view = publicView(state, now);
  const service = view.services[0];
  const days = view.slots[service.minutes];
  const day = Object.keys(days).sort()[0];
  return { state, day, time: days[day][0], serviceId: service.id };
}

describe("times", () => {
  it("follows UK summer time", () => {
    expect(new Date(toTs("2027-01-10", "09:00", tz)).toISOString()).toBe(
      "2027-01-10T09:00:00.000Z",
    );
    expect(new Date(toTs("2027-07-10", "09:00", tz)).toISOString()).toBe(
      "2027-07-10T08:00:00.000Z",
    );
    const summer = toTs("2027-07-10", "09:00", tz);
    expect([dayOf(summer, tz), timeOf(summer, tz)]).toEqual(["2027-07-10", "09:00"]);
  });
});

describe("booking on the public page", () => {
  it("takes the time away from everyone else", () => {
    const { state, day, time, serviceId } = openCoach();
    const order = { serviceId, day, time, token: "a".repeat(24), client };
    const { state: next } = apply(state, "event.book", order, now);
    expect(next.bookings).toHaveLength(1);
    expect(openTimes(next, day, 60, now)).not.toContain(time);
    expect(() => apply(next, "event.book", { ...order, token: "b".repeat(24) }, now)).toThrow(
      /just gone/,
    );
  });

  it("lets nobody else hold or book a time that's gone, or one too close to it", () => {
    const { state, day, time, serviceId } = openCoach();
    const at = (minutes) => timeOf(toTs(day, time, tz) + minutes * 60_000, tz);
    const booked = apply(
      state,
      "event.book",
      { serviceId, day, time, token: "a".repeat(24), client },
      now,
    ).state;
    booked.hours.gap = 30;
    const pick = (action, when) =>
      apply(booked, action, { serviceId, day, time: when, token: "b".repeat(24), client }, now);
    for (const action of ["event.hold", "event.checkout", "event.book"]) {
      expect(() => pick(action, time)).toThrow(/just gone/);
      /* a 60 minute session and a 30 minute gap */
      expect(() => pick(action, at(75))).toThrow(/just gone/);
      expect(() => pick(action, at(90))).not.toThrow();
    }
  });

  it("holds a picked time for one visitor", () => {
    const { state, day, time, serviceId } = openCoach();
    const held = apply(
      state,
      "event.hold",
      { serviceId, day, time, token: "a".repeat(24) },
      now,
    ).state;
    const free = (token) => publicView(held, now, token).slots[60]?.[day] ?? [];
    expect(free("a".repeat(24))).toContain(time);
    expect(free("b".repeat(24))).not.toContain(time);
  });

  it("never shows client details", () => {
    const { state, day, time, serviceId } = openCoach();
    const order = { serviceId, day, time, token: "a".repeat(24), client };
    const next = apply(state, "event.book", order, now).state;
    expect(JSON.stringify(publicView(next, now))).not.toContain(client.email);
  });
});

describe("the order of the landing page", () => {
  const first = ["pains", "about", "gains", "sessions", "steps", "reviews", "faqs"];
  it("puts sessions first on pages the coach never arranged", () => {
    const { state } = openCoach();
    state.page.sections = first;
    delete state.page.arranged;
    expect(publicView(state, now).page.sections[0]).toBe("sessions");
  });

  it("keeps an order the coach chose", () => {
    const { state } = openCoach();
    const page = { ...fill(state.page), name: "Hannah Whitlock", sections: first };
    const next = apply(state, "savePage", page, now).state;
    expect(publicView(next, now).page.sections).toEqual(first);
  });
});
