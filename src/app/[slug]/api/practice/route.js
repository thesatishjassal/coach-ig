import { json, readJson, route } from "@/server/http";
import { ownerOf } from "@/server/session";
import { afterConnecting } from "@/server/setup";

/** Demo only: shows a connection as connected without connecting anything. */
export const POST = route(async (request, { slug }) => {
  const { coach } = await ownerOf(slug);
  const { name } = await readJson(request);
  coach.integrations.practice(name);
  return json({ go: afterConnecting(coach, name) });
});
