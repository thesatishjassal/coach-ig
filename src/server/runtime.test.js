import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "falcoon-test-"));

/** The preview with its sample account, in a folder of its own. */
async function openPreview() {
  vi.stubEnv("FALCOON_SHOWCASE", "1");
  for (const name of ["TEMP", "TMP", "TMPDIR"]) vi.stubEnv(name, temp);
  vi.useFakeTimers({ now: Date.parse("2027-01-05T09:00:00Z") });
  return (await import("./runtime")).getRuntime;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  delete globalThis.__falcoon;
  fs.rmSync(temp, { recursive: true, force: true });
});

it("starts the preview afresh after an hour, so nothing a visitor typed stays", async () => {
  const getRuntime = await openPreview();
  const coach = () => getRuntime().byId("k1");
  const name = coach().read().account.name;
  const old = coach().read();
  coach().write(old, { ...old, account: { ...old.account, name: "Someone Else" } });
  vi.advanceTimersByTime(30 * 60_000);
  expect(coach().read().account.name).toBe("Someone Else");
  vi.advanceTimersByTime(31 * 60_000);
  expect(coach().read().account.name).toBe(name);
});

describe("the records kept in memory", () => {
  it("are never changed by a page that only shows them", async () => {
    const runtime = (await openPreview())();
    const { accountView } = await import("./setup");
    const coach = runtime.byId("k1");
    const before = JSON.stringify(coach.look());
    runtime.publicPage(coach);
    runtime.publicPage(coach, { owner: true, token: "a-visitor-token" });
    runtime.dashboardState(coach);
    runtime.admin.state();
    accountView({ coach });
    expect(JSON.stringify(coach.look())).toBe(before);
  });

  it("show a change straight away, and match the files", async () => {
    const runtime = (await openPreview())();
    const coach = runtime.byId("k1");
    const { account } = coach.look();
    coach.change("saveProfile", { ...account, name: "Dr Hannah Reed" });
    expect(runtime.publicPage(coach).name).toBe("Dr Hannah Reed");
    expect(runtime.dashboardState(coach).account.name).toBe("Dr Hannah Reed");
    expect(coach.look()).toEqual(coach.read());
  });
});

it("stops one visitor sending too much, without shutting out everyone else", async () => {
  const coach = (await openPreview())().byId("k1");
  const send = (who, times) =>
    Array.from({ length: times }, () => coach.allowRequest(who)).filter(Boolean).length;
  expect(send("203.0.113.9", 250)).toBe(200);
  expect(send("198.51.100.4", 5)).toBe(5);
  vi.advanceTimersByTime(60 * 60_000);
  expect(send("203.0.113.9", 5)).toBe(5);
});

it("tells the coach once when a session is about to start", async () => {
  const coach = (await openPreview())().byId("k1");
  const { loadDashboard } = await import("./dashboard");
  const [next] = coach
    .look()
    .bookings.filter((b) => b.status === "booked" && Date.parse(b.start) > Date.now())
    .sort((a, b) => (a.start < b.start ? -1 : 1));
  const notices = () =>
    loadDashboard(coach).notifications.filter((n) => n.type === "soon" && n.bookingId === next.id);
  vi.setSystemTime(Date.parse(next.start) - 11 * 60_000);
  expect(notices()).toHaveLength(0);
  vi.setSystemTime(Date.parse(next.start) - 9 * 60_000);
  expect(notices()).toHaveLength(1);
  expect(notices()).toHaveLength(1);
});
