import { json, route } from "@/server/http";
import { ownerOf } from "@/server/session";
import { loadDashboard } from "@/server/dashboard";

export const GET = route(async (_request, { slug }) =>
  json(loadDashboard((await ownerOf(slug)).coach)),
);
