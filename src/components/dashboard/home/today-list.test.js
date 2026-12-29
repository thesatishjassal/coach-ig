import { describe, expect, it } from "vitest";
import { sampleCoach } from "@/server/seed/coach";
import { pickToday, todayList } from "./today-list";
import { createView } from "../view";

const now = Date.parse("2027-01-05T09:00:00Z");

describe("the list on Home", () => {
  it("starts a new coach with what stops people booking and paying", () => {
    const state = { ...sampleCoach(now, true), status: "new" };
    const view = createView(state, now, "ana", "http://localhost:3000");
    expect(todayList(state, view, "").map((item) => item.key)).toEqual(["photo", "place", "pay"]);
  });

  it("keeps to the same five all day", () => {
    const morning = pickToday([], ["a", "b", "c", "d", "e", "f", "g"]);
    expect(morning).toEqual(["a", "b", "c", "d", "e"]);
    expect(pickToday(morning, ["b", "c", "d", "e", "f", "g"])).toEqual(morning);
    expect(pickToday(["a"], ["a", "b"])).toEqual(["a", "b"]);
  });
});
