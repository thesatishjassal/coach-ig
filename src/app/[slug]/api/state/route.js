import { loadDashboard } from "@/server/dashboard";
import { jsonIfNew, route } from "@/server/http";
import { ownerOf } from "@/server/session";

export const GET = route(async (request, { slug }) =>
  jsonIfNew(request, loadDashboard((await ownerOf(slug)).coach)),
);
