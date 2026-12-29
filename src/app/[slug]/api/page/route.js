import { json, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf, isAdmin } from "@/server/session";

/** What the public page shows. No client details, only which times are free. */
export const GET = route(async (request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  const token = request.nextUrl.searchParams.get("t");
  return json(getRuntime().publicPage(coach, owner, token, await isAdmin()));
});
