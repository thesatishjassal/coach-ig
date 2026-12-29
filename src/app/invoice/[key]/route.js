import { redirect } from "next/navigation";
import { route } from "@/server/http";
import { firstCoach } from "@/server/webhooks";

/** Invoice links sent before every coach had their own address. */
export const GET = route(async (request, { key }) => {
  redirect(`/${firstCoach().slug}/invoice/${encodeURIComponent(key)}${request.nextUrl.search}`);
});
