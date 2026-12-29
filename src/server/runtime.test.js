import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "falcoon-test-"));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  delete globalThis.__falcoon;
  fs.rmSync(temp, { recursive: true, force: true });
});

it("starts the preview afresh after an hour, so nothing a visitor typed stays", async () => {
  vi.stubEnv("FALCOON_SHOWCASE", "1");
  for (const name of ["TEMP", "TMP", "TMPDIR"]) vi.stubEnv(name, temp);
  vi.useFakeTimers({ now: Date.parse("2027-01-05T09:00:00Z") });
  const { getRuntime } = await import("./runtime");
  const coach = () => getRuntime().byId("k1");
  const name = coach().read().account.name;
  const old = coach().read();
  coach().write(old, { ...old, account: { ...old.account, name: "Someone Else" } });
  vi.advanceTimersByTime(30 * 60_000);
  expect(coach().read().account.name).toBe("Someone Else");
  vi.advanceTimersByTime(31 * 60_000);
  expect(coach().read().account.name).toBe(name);
});
