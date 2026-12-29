import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { createAccounts } from "./accounts";

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "falcoon-accounts-"));
afterAll(() => fs.rmSync(folder, { recursive: true, force: true }));

it("changes a password only with the old one, and logs out everywhere", async () => {
  const accounts = createAccounts(folder);
  const email = "ana@example.com";
  const user = await accounts.register(
    { name: "Ana", email, password: "first password" },
    () => {},
  );
  const ticket = accounts.open(user);
  const change = (current, password, trusted) =>
    accounts.changePassword(user, { current, password }, trusted);

  await expect(change("wrong", "second password")).rejects.toThrow("isn’t right");
  await expect(change("first password", "short")).rejects.toThrow("8 or more");
  await expect(change("first password", "first password")).rejects.toThrow("different");
  expect(accounts.who(ticket)).toBeTruthy();

  await change("first password", "second password");
  expect(accounts.who(ticket)).toBeNull();
  await expect(accounts.login({ email, password: "first password" })).rejects.toThrow();
  expect((await accounts.login({ email, password: "second password" })).id).toBe(user.id);
});
