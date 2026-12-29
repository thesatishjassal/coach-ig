import crypto from "node:crypto";
import { messageOf, say } from "@/lib/domain/errors";
import { SHOWCASE } from "@/lib/showcase";
import { ADMIN_PASSWORD, DEMO, SAMPLE_COOKIE, SITE_URL } from "@/server/config";
import { HttpError, json, readJson, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import {
  currentUser,
  homeOf,
  openLogin,
  sameSecret,
  setCookie,
  signIn,
  signInAdmin,
  signOut,
  signOutAdmin,
} from "@/server/session";

async function sendResetLink(email) {
  const { accounts, falcoonMail } = getRuntime();
  accounts.throttle(
    `forgot:${String(email || "")
      .toLowerCase()
      .slice(0, 200)}`,
    3,
  )();
  const found = accounts.forgot(email);
  if (!found) return;
  const link = `${SITE_URL}/reset#${found.token}`;
  if (DEMO) {
    console.log(`Password link for ${found.user.email}: ${link}`);
    return;
  }
  const hello = `Hello${found.user.name ? ` ${found.user.name}` : ""},`;
  falcoonMail(
    found.user.email,
    "Choose a new Falcoon password",
    `${hello}\n\nUse this link to choose a new password. It works once, for an hour.\n\n${link}\n\nIf you didn’t ask for this, you can ignore it.`,
  ).catch((error) => console.error("Password email:", messageOf(error)));
}

const actions = {
  async register(payload) {
    if (SHOWCASE) throw say("Sign-ups aren’t open yet. Try the sample account.");
    const { accounts, newCoach } = getRuntime();
    accounts.throttle("new", 60)();
    /* nothing to fill in while the login is open: a new test coach each time */
    const details = (await openLogin())
      ? {
          name: "New coach",
          email: `coach-${Date.now()}@example.com`,
          password: crypto.randomBytes(18).toString("base64url"),
        }
      : payload;
    const user = await accounts.register(details, newCoach);
    await signIn(user);
    return { go: `/${accounts.coach(user.coach)?.slug}/setup` };
  },
  async login(payload) {
    const user = await getRuntime().accounts.login(payload);
    await signIn(user);
    return { go: homeOf(user) };
  },
  async open(payload) {
    if (!(await openLogin())) throw new HttpError(404, "Not found");
    const { accounts } = getRuntime();
    const coach = accounts.bySlug(String(payload.slug));
    const user = coach && accounts.userOf(coach.id);
    if (!user) throw say("That account isn’t here any more");
    await signIn(user);
    return { go: homeOf(user) };
  },
  async logout() {
    await signOut();
    return { go: "/login" };
  },
  async reset(payload) {
    const user = await getRuntime().accounts.reset(payload);
    await signIn(user);
    return { go: homeOf(user) };
  },
  /** Logs out everywhere else, and keeps this browser logged in. */
  async password(payload) {
    const user = await currentUser();
    if (!user) throw say("The sample account has no password. Log in to your own account first.");
    const { accounts } = getRuntime();
    await signIn(await accounts.changePassword(user, payload, await openLogin()));
    return { changed: true };
  },
  async forgot(payload) {
    await sendResetLink(payload.email);
    return { sent: true }; // the same answer whether or not there's an account
  },
  async admin(payload) {
    if (ADMIN_PASSWORD && (await openLogin())) {
      await signInAdmin();
      return { go: "/admin" };
    }
    const miss = getRuntime().accounts.throttle("admin", 8);
    if (!ADMIN_PASSWORD || !sameSecret(payload.password || "", ADMIN_PASSWORD)) {
      miss();
      throw say("That password isn’t right");
    }
    await signInAdmin();
    return { go: "/admin" };
  },
  async adminlogout() {
    await signOutAdmin();
    return { go: "/admin/login" };
  },
  async sample() {
    const { byId, sampleKey } = getRuntime();
    const coach = DEMO ? byId("k1") : null;
    if (!coach) throw new HttpError(404, "Not found");
    await setCookie(SAMPLE_COOKIE, sampleKey, 86_400);
    return { go: `/${coach.slug}` };
  },
};

export const POST = route(async (request, { action }) => {
  if (!Object.hasOwn(actions, action)) throw new HttpError(404, "Not found");
  return json(await actions[action](await readJson(request)));
});
