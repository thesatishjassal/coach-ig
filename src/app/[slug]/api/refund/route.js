import { json, readJson, route } from "@/server/http";
import { refund } from "@/server/payments";
import { getRuntime } from "@/server/runtime";
import { ownerOf } from "@/server/session";

export const POST = route(async (request, { slug }) => {
  const { coach } = await ownerOf(slug);
  const payload = await readJson(request);
  await refund(coach, payload.id);
  coach.soon();
  return json({ state: getRuntime().dashboardState(coach) });
});
