import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { SHOWCASE } from "@/lib/showcase";
import { GOOGLE_STATE_COOKIE, SITE_URL } from "@/server/config";
import { route } from "@/server/http";
import { setCookie } from "@/server/session";

/** Sends the coach to Google's own sign-in page. */
export const GET = route(async () => {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TEST_API } = process.env;
  if (SHOWCASE || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) redirect("/login");
  const state = crypto.randomBytes(18).toString("hex");
  await setCookie(GOOGLE_STATE_COOKIE, state, 900);
  const query = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${SITE_URL}/auth/google/back`,
    response_type: "code",
    state,
    scope: "openid email profile",
    prompt: "select_account",
  });
  redirect(
    `${TEST_API ? `${TEST_API}/google-signin` : "https://accounts.google.com/o/oauth2/v2/auth"}?${query}`,
  );
});
