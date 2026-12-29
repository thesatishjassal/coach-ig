import os from "node:os";
import path from "node:path";
import { SHOWCASE } from "@/lib/showcase";

const env = process.env;

/** Vercel tells each site its own address: the main one, or the branch it was built from. */
const vercelHost =
  env.VERCEL_ENV === "production"
    ? env.VERCEL_PROJECT_PRODUCTION_URL
    : env.VERCEL_BRANCH_URL || env.VERCEL_URL;

/** The public address, without a slash at the end. */
export const SITE_URL = (
  env.SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")
).replace(/\/+$/, "");
export const DATA_DIR = SHOWCASE
  ? path.join(os.tmpdir(), "falcoon")
  : env.DATA_DIR || path.join(process.cwd(), "data");
export const ADMIN_PASSWORD = env.ADMIN_PASSWORD || "";
export const EVENTS_KEY = env.EVENTS_KEY || "";
/** Opens the sample coach and practice connections. Only for your own computer and the preview. */
export const DEMO = SHOWCASE || env.FALCOON_DEMO === "1";

/** No emails or passwords while the site is being built. Only for your own computer. */
export const OPEN_LOGIN = env.FALCOON_OPEN_LOGIN === "1";

const secure = SITE_URL.startsWith("https://");
export const SESSION_COOKIE = secure ? "__Host-falcoon" : "falcoon";
export const ADMIN_COOKIE = `${SESSION_COOKIE}-admin`;
export const SAMPLE_COOKIE = "falcoon-sample";
export const GOOGLE_STATE_COOKIE = "falcoon-g";

/** Refuses to run with settings that would be unsafe on a public address. */
export function checkConfig() {
  if (SHOWCASE) return; // only made-up people there, and no real connections
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(SITE_URL).hostname);
  if (OPEN_LOGIN && !local) {
    throw new Error(
      "FALCOON_OPEN_LOGIN lets anyone in, so it is only for your own computer. Remove it before going online.",
    );
  }
  if (DEMO && !local) {
    throw new Error(
      "FALCOON_DEMO is only for your own computer. Remove it, or set SITE_URL to a localhost address.",
    );
  }
  if (!local && (!ADMIN_PASSWORD || !secure)) {
    throw new Error(
      "To run online, set ADMIN_PASSWORD and SITE_URL (starting with https://) in .env first.",
    );
  }
}
