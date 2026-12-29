import { HttpError, jsonIfNew, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { isAdmin } from "@/server/session";

export const GET = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in again");
  return jsonIfNew(request, getRuntime().admin.state());
});
