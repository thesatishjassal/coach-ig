import { json, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf } from "@/server/session";

export const POST = route(async (_request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  if (!owner && getRuntime().isOpen(coach, coach.read())) coach.countVisit();
  return json({});
});
