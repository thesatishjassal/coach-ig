import { json, readJson, route } from "@/server/http";
import { ownerOf } from "@/server/session";
import { accountView, saveAccount } from "@/server/setup";

export const GET = route(async (_request, { slug }) => json(accountView(await ownerOf(slug))));

export const POST = route(async (request, { slug }) => {
  const visit = await ownerOf(slug);
  saveAccount(visit.coach, await readJson(request));
  return json(accountView(visit));
});
