import * as Store from "@/lib/domain/booking";
import { picture, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf, isAdmin } from "@/server/session";

/** Pictures the coach uploaded: ?s= is a session's id, or "logo". Without it, the coach's own photo. */
export const GET = route(async (request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  const state = coach.read();
  if (!owner && !getRuntime().isOpen(coach, state) && !(await isAdmin())) return picture("");
  const key = request.nextUrl.searchParams.get("s");
  if (key === "logo") return picture(state.page.logo);
  const service = key && Store.byId(state.services, key);
  if (service) return picture(service.on || owner ? service.image : "");
  return picture(state.page.photo);
});
