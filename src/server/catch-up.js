import "server-only";
import { cache } from "react";
import { SHOWCASE } from "@/lib/showcase";
import { SAMPLE_COOKIE, SITE_URL } from "./config";
import { getRuntime } from "./runtime";

/**
 * On Vercel one server draws pages and another saves changes, each with its own disk. So the preview
 * copies the sample's latest records before drawing a page. If that fails, the page uses its own copy.
 */
export const catchUp = cache(async (coach) => {
  if (!SHOWCASE || !coach) return;
  try {
    const answer = await fetch(`${SITE_URL}/${coach.slug}/api/state`, {
      cache: "no-store",
      headers: { cookie: `${SAMPLE_COOKIE}=${getRuntime().sampleKey}` },
      signal: AbortSignal.timeout(3000),
    });
    if (answer.ok) coach.write(coach.read(), await answer.json());
  } catch {
    /* its own copy will do */
  }
});
