import os from "node:os";
import { afterEach, describe, expect, it, vi } from "vitest";

/** The settings as they would be with only these set. */
async function configWith(settings) {
  vi.resetModules();
  for (const name of [
    "SITE_URL",
    "DATA_DIR",
    "ADMIN_PASSWORD",
    "FALCOON_DEMO",
    "FALCOON_OPEN_LOGIN",
    "FALCOON_SHOWCASE",
    "VERCEL_ENV",
    "VERCEL_URL",
    "VERCEL_BRANCH_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
  ]) {
    vi.stubEnv(name, settings[name] ?? "");
  }
  return import("./config");
}

afterEach(() => vi.unstubAllEnvs());

describe("settings", () => {
  it("runs as a preview on Vercel, with nothing filled in", async () => {
    const config = await configWith({
      FALCOON_SHOWCASE: "1",
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "coach.example.app",
      VERCEL_URL: "coach-abc123.example.app",
    });
    expect(config.SITE_URL).toBe("https://coach.example.app");
    expect(config.DATA_DIR.startsWith(os.tmpdir())).toBe(true);
    expect(config.DEMO).toBe(true);
    expect(() => config.checkConfig()).not.toThrow();
  });

  it("gives a branch its own address", async () => {
    const config = await configWith({
      FALCOON_SHOWCASE: "1",
      VERCEL_ENV: "preview",
      VERCEL_PROJECT_PRODUCTION_URL: "coach.example.app",
      VERCEL_BRANCH_URL: "coach-git-new.example.app",
    });
    expect(config.SITE_URL).toBe("https://coach-git-new.example.app");
  });

  it("still refuses to run a real site that is open to anyone", async () => {
    const online = { SITE_URL: "https://falcoon.example", ADMIN_PASSWORD: "a-long-password" };
    const check = async (settings) => (await configWith(settings)).checkConfig;
    expect(await check(online)).not.toThrow();
    expect(await check({ ...online, FALCOON_DEMO: "1" })).toThrow(/FALCOON_DEMO/);
    expect(await check({ ...online, FALCOON_OPEN_LOGIN: "1" })).toThrow(/FALCOON_OPEN_LOGIN/);
    expect(await check({ ...online, ADMIN_PASSWORD: "" })).toThrow(/ADMIN_PASSWORD/);
  });
});
