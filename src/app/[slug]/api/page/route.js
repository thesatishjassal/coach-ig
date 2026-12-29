import { json, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf, isAdmin } from "@/server/session";

/** The public page's latest details, as this visitor may see them. No client details, only free times. */
export const GET = route(async (request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  const token = request.nextUrl.searchParams.get("t");
  return json(getRuntime().publicPage(coach, { owner, founder: await isAdmin(), token }));
});
