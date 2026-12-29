import { redirect } from "next/navigation";
import { route } from "@/server/http";
import { firstCoach } from "@/server/webhooks";

/** /page was the first coach's address before every coach had their own. */
export const GET = route(async (request, { session = [] }) => {
  const path = ["", firstCoach().slug, "page", ...session.map(encodeURIComponent)].join("/");
  redirect(path + request.nextUrl.search);
});
