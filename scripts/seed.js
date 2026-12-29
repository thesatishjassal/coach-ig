/**
 * npm run seed          fresh sample records, dated around today
 * npm run seed:empty    no clients, bookings or notifications, ready for a real coach
 *
 * Replaces the first coach and Falcoon's list in data/. Coaches who registered keep their own files.
 * Stop the server first.
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import * as Admin from "../src/lib/domain/admin";
import { FILES } from "../src/lib/domain/booking";
import { sampleAdmin } from "../src/server/seed/admin";
import { sampleCoach } from "../src/server/seed/coach";

loadEnvConfig(process.cwd());
const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const empty = process.argv.includes("--empty");
const now = Date.now();
const coach = sampleCoach(now, empty);

fs.mkdirSync(dir, { recursive: true });
const write = (name, value) =>
  fs.writeFileSync(path.join(dir, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
for (const name of FILES) write(name, coach[name]);
write("admin", empty ? Admin.blank(now) : sampleAdmin(now));
console.log(`Wrote ${[...FILES, "admin"].map((name) => `${name}.json`).join(", ")} to ${dir}`);
