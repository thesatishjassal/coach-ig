import { describe, expect, it } from "vitest";
import { sampleCoach } from "./coach";

const links = (state) =>
  Object.fromEntries(
    state.bookings.filter((b) => b.invoice).map((b) => [`${b.id} ${b.start}`, b.invoice.key]),
  );

describe("the sample coach", () => {
  it("is the same on every server, so an invoice link works on all of them", () => {
    const first = links(sampleCoach(Date.parse("2027-01-05T09:00:00Z")));
    const second = links(sampleCoach(Date.parse("2027-01-05T09:20:00Z")));
    expect(Object.keys(first).length).toBeGreaterThan(50);
    expect(second).toEqual(first);
    expect(new Set(Object.values(first)).size).toBe(Object.keys(first).length);
  });
});
