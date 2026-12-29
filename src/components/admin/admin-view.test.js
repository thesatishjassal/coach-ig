import { describe, expect, it } from "vitest";
import { withoutSamples } from "./admin-view";

describe("withoutSamples", () => {
  it("leaves out sample coaches and everything of theirs, and keeps real ones", () => {
    const of = (...ids) => ids.map((coachId) => ({ coachId }));
    const out = withoutSamples({
      coaches: [{ id: "k1", here: true }, { id: "k2", sample: true }, { id: "k1001" }],
      clients: of("k1", "k1001"),
      sales: of("k2", "k1001"),
      fees: of("k2"),
      log: of("k1001"),
    });
    expect(out).toEqual({
      coaches: [{ id: "k1001" }],
      clients: of("k1001"),
      sales: of("k1001"),
      fees: [],
      log: of("k1001"),
    });
  });
});
