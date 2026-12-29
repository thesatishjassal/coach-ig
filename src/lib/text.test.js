import { describe, expect, it } from "vitest";
import { timeThere } from "./text";

const uk = "Europe/London";

describe("times for clients abroad", () => {
  it("says nothing extra when the clocks match", () => {
    const at = Date.parse("2027-01-05T14:30:00Z");
    expect(timeThere(at, uk, uk)).toBe("");
    expect(timeThere(at, uk, "Europe/Lisbon")).toBe("");
  });

  it("follows British Summer Time", () => {
    expect(timeThere(Date.parse("2027-01-05T14:30:00Z"), uk, "Asia/Dubai")).toBe("18:30");
    expect(timeThere(Date.parse("2027-07-05T13:30:00Z"), uk, "Asia/Dubai")).toBe("17:30");
  });

  it("names the day when it is a different one there", () => {
    expect(timeThere(Date.parse("2027-01-05T17:00:00Z"), uk, "Australia/Sydney")).toBe("Wed 04:00");
  });
});
