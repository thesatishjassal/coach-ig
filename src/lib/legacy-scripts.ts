export type LegacyScreen = "dashboard" | "admin" | "account" | "public";

const scripts: Record<LegacyScreen, string[]> = {
  dashboard: [
    "coach/types.js",
    "coach/auto.js",
    "coach/store.js",
    "coach/api.js",
    "start/bridge.js",
    "coach/app.js",
  ],
  admin: [
    "coach/types.js",
    "coach/auto.js",
    "coach/store.js",
    "coach/adm.js",
    "coach/admin.js",
  ],
  account: ["start/me.js"],
  public: [
    "coach/types.js",
    "coach/auto.js",
    "coach/store.js",
    "coach/api.js",
    "start/top.js",
    "coach/page.js",
  ],
};

export function legacyScriptsFor(screen: LegacyScreen): string[] {
  return scripts[screen].map((file) => `/assets/${file}`);
}
