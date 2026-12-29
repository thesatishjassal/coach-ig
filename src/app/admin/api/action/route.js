import { HttpError, json, readJson, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { isAdmin } from "@/server/session";

export const POST = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in again");
  const { action, payload } = await readJson(request);
  return json(getRuntime().admin.apply(action, payload));
});
