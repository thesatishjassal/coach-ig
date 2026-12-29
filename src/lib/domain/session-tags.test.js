import { describe, expect, it } from "vitest";
import { sampleCoach } from "@/server/seed/coach";
import { meetByFor } from "./automation";
import { apply, publicView } from "./booking";
import { NICHES } from "./niches";
import { fill, T } from "./page-content";
import { BODIES } from "./professional";
import { filtersFor, tagWords } from "./session-tags";

const NOW = Date.parse("2027-01-05T09:00:00Z");
function withTags(tags) {
  const state = sampleCoach(NOW);
  const [first, ...rest] = state.services;
  const services = [{ ...first, ...tags }, ...rest];
  return apply(state, "saveServices", { services }, NOW).state;
}
function book(state) {
  const { slots } = publicView(state, NOW);
  const { id, minutes } = state.services[0];
  const day = Object.keys(slots[minutes]).sort()[0];
  const [time] = slots[minutes][day];
  const client = { name: "Sam", email: "sam@example.com" };
  const order = { serviceId: id, day, time, token: "sams-own-token", client };
  return {
    order,
    ...apply(state, "event.book", order, NOW),
  };
}

it("every kind of work has starter words, jobs and professional bodies", () => {
  for (const { key, roles } of NICHES.flatMap(({ kinds }) => kinds)) {
    expect(roles.length, key).toBeGreaterThan(0);
    expect(T[key], key).toBeTruthy();
    expect(BODIES[key]?.length, key).toBeGreaterThan(0);
    expect(fill({ type: key }).pains.length, key).toBeGreaterThan(0);
  }
});

describe("a session's tags", () => {
  it("say what it is, with older sessions as one to one, online", () => {
    expect(tagWords({ price: 50 }, "Zoom")).toEqual({
      format: "One to one",
      price: "Paid",
      pay: "Pay online",
      platform: "Zoom",
    });
    expect(tagWords({ price: 0, format: "group", platform: "google" }, "Zoom")).toEqual({
      format: "Group",
      price: "Free",
      pay: "",
      platform: "Google Meet",
    });
  });

  it("offer a filter only where sessions differ", () => {
    const service = (more) => ({ tags: tagWords({ price: 50, ...more }, "Zoom") });
    expect(filtersFor([service(), service()])).toEqual([]);
    expect(filtersFor([service(), service({ format: "group" })])).toEqual(["One to one", "Group"]);
  });

  it("paid offline: books without asking for money online", () => {
    const state = withTags({ pay: "offline", payLink: "https://example.com/pay" });
    const { result, order } = book(state);
    expect(result.paymentLink).toBe("");
    expect(() => apply(state, "event.checkout", order, NOW)).toThrow("paid for directly");
    expect(book(withTags({ payLink: "https://example.com/pay" })).result.paymentLink).toContain(
      "example.com",
    );
  });

  it("use the session's own platform", () => {
    const other = book(withTags({ platform: "other", joinLink: "https://teams.example.com/a" }));
    expect(other.result.meetingLink).toBe("https://teams.example.com/a");

    const zoom = withTags({ platform: "zoom" });
    zoom.auto.links = { google: { on: true }, zoom: { on: true } };
    const [first, second] = zoom.services;
    expect(meetByFor(zoom, { serviceId: first.id })).toBe("zoom");
    expect(meetByFor(zoom, { serviceId: second.id })).toBe("google");
    zoom.auto.links.zoom.on = false;
    expect(meetByFor(zoom, { serviceId: first.id })).toBe("");
  });
});
