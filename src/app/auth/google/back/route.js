import { redirect } from "next/navigation";
import { messageOf } from "@/lib/domain/errors";
import { GOOGLE_STATE_COOKIE, SITE_URL } from "@/server/config";
import { route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { homeOf, readCookie, sameSecret, setCookie, signIn } from "@/server/session";
import { oneLine } from "@/server/setup";

const failed = (message) => `/login#${encodeURIComponent(message)}`;

async function finish(code) {
  const { GOOGLE_CLIENT_ID = "", GOOGLE_CLIENT_SECRET = "", TEST_API } = process.env;
  const response = await fetch(
    TEST_API ? `${TEST_API}/google-token` : "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${SITE_URL}/auth/google/back`,
        grant_type: "authorization_code",
      }),
    },
  );
  const token = await response.json();
  /* straight from Google over HTTPS, so the signature doesn't need checking again */
  const who = JSON.parse(
    Buffer.from(String(token.id_token).split(".")[1] || "", "base64url").toString(),
  );
  if (who.aud !== GOOGLE_CLIENT_ID || !who.sub || !who.email || who.email_verified !== true) {
    throw new Error("Google sent no checked email");
  }
  const { accounts, newCoach } = getRuntime();
  const user = accounts.google(
    { sub: who.sub, email: who.email, name: oneLine(who.name, 80) },
    newCoach,
  );
  await signIn(user);
  return homeOf(user);
}

export const GET = route(async (request) => {
  const query = request.nextUrl.searchParams;
  const state = await readCookie(GOOGLE_STATE_COOKIE);
  const code = query.get("code");
  await setCookie(GOOGLE_STATE_COOKIE, "", 0);
  if (!state || !sameSecret(state, query.get("state") || "") || !code) {
    redirect(failed("Google sign-in didn’t finish. Please try again."));
  }
  const to = await finish(code).catch((error) => {
    console.error("Google sign-in:", messageOf(error));
    return failed("Google didn’t answer. Please try again.");
  });
  redirect(to);
});
