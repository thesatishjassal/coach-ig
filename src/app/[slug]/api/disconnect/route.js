import { json, readJson, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { ownerOf } from "@/server/session";

export const POST = route(async (request, { slug }) => {
  const { coach } = await ownerOf(slug);
  const payload = await readJson(request);
  await coach.integrations.disconnect(payload.name);
  coach.soon();
  return json({ state: getRuntime().dashboardState(coach) });
});
