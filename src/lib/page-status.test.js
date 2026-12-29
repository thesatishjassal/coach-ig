import { describe, expect, it } from "vitest";
import { pageNotice } from "./page-status";

describe("why a page isn't open", () => {
  it("says nothing about an open page", () => {
    expect(pageNotice({ status: "live", published: true })).toBeNull();
  });
  it("sends a new coach to the step that's left", () => {
    expect(pageNotice({ status: "new", published: false }).link[0]).toBe("setup");
    expect(pageNotice({ status: "new", published: true }).title).toMatch(/checking/);
    expect(pageNotice({ status: "live", published: false }).link[0]).toBe("profile");
  });
  it("puts Falcoon's own decision first", () => {
    expect(pageNotice({ status: "off", published: false }).title).toMatch(/paused/);
  });
});
