import { describe, expect, it } from "vitest";
import { legacyScriptsFor } from "./legacy-scripts";

describe("legacy screen scripts", () => {
  it("loads dashboard dependencies before the dashboard", () => {
    expect(legacyScriptsFor("dashboard")).toEqual([
      "/assets/coach/types.js",
      "/assets/coach/auto.js",
      "/assets/coach/store.js",
      "/assets/coach/api.js",
      "/assets/start/bridge.js",
      "/assets/coach/app.js",
    ]);
  });

  it("loads public booking dependencies before the public page", () => {
    expect(legacyScriptsFor("public").slice(-2)).toEqual([
      "/assets/start/top.js",
      "/assets/coach/page.js",
    ]);
  });

  it("uses a dedicated script entry point for each remaining legacy screen", () => {
    expect(legacyScriptsFor("account")).toEqual(["/assets/start/me.js"]);
    expect(legacyScriptsFor("admin").at(-1)).toBe("/assets/coach/admin.js");
  });
});
