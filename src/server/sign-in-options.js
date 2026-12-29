import "server-only";
import { redirect } from "next/navigation";
import { SHOWCASE } from "@/lib/showcase";
import { DEMO } from "./config";
import { getRuntime } from "./runtime";
import { currentUser, homeOf, openLogin } from "./session";

/** Someone already signed in goes straight to their dashboard. */
export async function skipIfSignedIn() {
  const user = await currentUser();
  if (user) redirect(homeOf(user));
}

/** The accounts to pick from when nobody is asked for a password. Null when they are asked. */
export async function openAccounts() {
  if (!(await openLogin())) return null;
  const { accounts } = getRuntime();
  return accounts
    .coaches()
    .filter((coach) => accounts.userOf(coach.id))
    .map(({ id, slug }) => ({ slug, name: accounts.userOf(id).name || slug }));
}

/** Which other ways to sign in to offer. */
export const signInOptions = () => ({
  preview: SHOWCASE,
  google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  sample: DEMO && !!getRuntime().byId("k1"),
});
