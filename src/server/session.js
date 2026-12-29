import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { BARE_ADDRESS } from "@/lib/bare-address";
import { SHOWCASE } from "@/lib/showcase";
import {
  ADMIN_COOKIE,
  ADMIN_PASSWORD,
  DEMO,
  OPEN_LOGIN,
  SAMPLE_COOKIE,
  SESSION_COOKIE,
} from "./config";
import { catchUp } from "./catch-up";
import { HttpError } from "./http";
import { getRuntime } from "./runtime";

const DAY = 86_400;

/** Compares two secrets without giving away how much of them matched. */
export function sameSecret(a, b) {
  const hash = (value) => crypto.createHash("sha256").update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

/** FALCOON_OPEN_LOGIN=1, and asked from this computer rather than another one on the same network. */
export async function openLogin() {
  if (!OPEN_LOGIN) return false;
  const host = ((await headers()).get("host") || "").replace(/:\d+$/, "");
  return ["localhost", "127.0.0.1", "[::1]"].includes(host);
}

export async function setCookie(name, value, maxAge) {
  (await cookies()).set(name, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: name.startsWith("__Host-"),
    maxAge,
  });
}

export async function readCookie(name) {
  return (await cookies()).get(name)?.value || "";
}

/** The cookie comes first: a build has no visitor and stops there, without opening anyone's records. */
export async function currentUser() {
  const ticket = await readCookie(SESSION_COOKIE);
  return getRuntime().accounts.who(ticket);
}

export async function signIn(user) {
  await setCookie(SESSION_COOKIE, getRuntime().accounts.open(user), 30 * DAY);
}

export async function signOut() {
  getRuntime().accounts.close(await readCookie(SESSION_COOKIE));
  await setCookie(SESSION_COOKIE, "", 0);
  await setCookie(SAMPLE_COOKIE, "", 0);
}

/** The preview runs as several servers that share no records, so there the cookie itself proves the password. */
const previewTicket = () =>
  crypto.createHmac("sha256", ADMIN_PASSWORD).update("falcoon-admin").digest("base64url");

export async function signInAdmin() {
  const { accounts } = getRuntime();
  const ticket = SHOWCASE
    ? previewTicket()
    : accounts.open({ admin: accounts.adminMark(ADMIN_PASSWORD) });
  await setCookie(ADMIN_COOKIE, ticket, DAY);
}

export async function signOutAdmin() {
  getRuntime().accounts.close(await readCookie(ADMIN_COOKIE));
  await setCookie(ADMIN_COOKIE, "", 0);
}

/**
 * The admin dashboard has its own password, never a coach's. Without one it stays closed, except in
 * the demo on your own computer.
 */
export const adminEnabled = () => !!ADMIN_PASSWORD || (DEMO && !SHOWCASE);

export async function isAdmin() {
  if (!ADMIN_PASSWORD) return adminEnabled();
  const ticket = await readCookie(ADMIN_COOKIE);
  return SHOWCASE
    ? sameSecret(ticket, previewTicket())
    : getRuntime().accounts.admin(ticket, ADMIN_PASSWORD);
}

/** Where a signed-in coach starts: their dashboard, or setup until their page is finished. */
export function homeOf(user) {
  const coach = getRuntime().byId(user.coach);
  if (!coach) return "/login";
  return `/${coach.slug}${coach.look().page.published ? "" : "/setup"}`;
}

/** Who is looking at this coach's address. Null when there is no such coach. */
export async function visit(slug) {
  const coach = getRuntime().bySlug(slug);
  if (!coach) return null;
  const user = await currentUser();
  const sample =
    DEMO &&
    coach.id === "k1" &&
    sameSecret(await readCookie(SAMPLE_COOKIE), getRuntime().sampleKey);
  return { coach, user, owner: user?.coach === coach.id || sample };
}

/** For pages: only the coach it belongs to gets past this. Visitors at the bare address get the public page. */
export async function requireOwner(slug) {
  const found = await visit(slug);
  if (!found) notFound();
  if (!found.owner && (await headers()).has(BARE_ADDRESS)) redirect(`/${found.coach.slug}/page`);
  if (!found.owner) redirect(found.user ? homeOf(found.user) : "/login");
  await catchUp(found.coach);
  return found;
}

/** For API routes: the same check, answered with a status code. */
export async function ownerOf(slug) {
  const found = await visit(slug);
  if (!found) throw new HttpError(404, "Not found");
  if (!found.owner) throw new HttpError(401, "Please log in again");
  return found;
}

export async function coachOf(slug) {
  const found = await visit(slug);
  if (!found) throw new HttpError(404, "Not found");
  return found;
}
