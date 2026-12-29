import { byId } from "@/lib/domain/booking";
import { picture, route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { coachOf, isAdmin } from "@/server/session";

/**
 * Pictures the coach uploaded: ?s= is a session's id, "logo", or "me" for their own photo. ?v= changes
 * with the picture, so one that everybody may see can be kept.
 */
export const GET = route(async (request, { slug }) => {
  const { coach, owner } = await coachOf(slug);
  const open = getRuntime().isOpen(coach);
  if (!open && !owner && !(await isAdmin())) return picture("");

  const { page, services } = coach.look();
  const key = request.nextUrl.searchParams.get("s") || "me";
  const keep = open && request.nextUrl.searchParams.has("v");
  if (key === "me") return picture(page.photo, keep);
  if (key === "logo") return picture(page.logo, keep);
  const service = byId(services, key);
  if (!service?.on && !owner) return picture("");
  return picture(service?.image, keep && service.on);
});
