import { describe, expect, it } from "vitest";
import { brandCss } from "./brand";

const read = (css, name) => new RegExp(`--${name}:([^;}]+)`).exec(css)?.[1];

describe("brand colours", () => {
  it("puts dark text on a light colour and white on a dark one", () => {
    expect(read(brandCss("#ffd700"), "on")).toBe("#1b1a18");
    expect(read(brandCss("#241f1c"), "on")).toBe("#fff");
  });
  it("darkens a light colour before white text goes on it", () => {
    expect(read(brandCss("#ffd700"), "deep")).not.toBe(read(brandCss("#ffd700"), "brand"));
  });
  it("uses the default instead of anything that isn't a colour", () => {
    expect(brandCss("red;}</style><script>")).toBe(brandCss("#241f1c"));
  });
});
