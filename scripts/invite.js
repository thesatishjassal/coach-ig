/** npm run invite -- hannah@example.com k1     prints a link for a coach who has no login yet */
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { messageOf } from "../src/lib/domain/errors";
import { createAccounts } from "../src/server/accounts";

loadEnvConfig(process.cwd());
const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const site = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
const [email, id] = process.argv.slice(2);

function invite() {
  const accounts = createAccounts(dir);
  if (!accounts.coach(id)) {
    if (id !== "k1") throw new Error(`There is no coach ${id}`);
    const { name } = JSON.parse(fs.readFileSync(path.join(dir, "account.json"), "utf8"));
    accounts.addCoach(name, "k1");
  }
  return `${site}/reset#${accounts.invite(email, id)}`;
}

if (!email || !id) {
  console.log("Use it like this:  npm run invite -- hannah@example.com k1");
  process.exitCode = 1;
} else {
  try {
    console.log(`Send this link to the coach. It works once, for 2 days:\n${invite()}`);
  } catch (error) {
    console.error(messageOf(error));
    process.exitCode = 1;
  }
}
