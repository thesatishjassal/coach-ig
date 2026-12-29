import { json, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf, isAdmin } from "@/server/session";

/** Counts a visit, and says whether this visitor may see more than everyone else: the coach, or Falcoon. */
export const POST = route(async (_request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  if (!owner && getRuntime().isOpen(coach)) coach.countVisit();
  return json({ mine: owner || (await isAdmin()) });
});
