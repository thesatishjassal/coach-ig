import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { catchUp } from "./catch-up";
import { getRuntime } from "./runtime";
import { isAdmin, visit } from "./session";

/** The public page as this visitor may see it. Shared by the page and its title, so it's worked out once. */
export const loadPublicPage = cache(async (slug) => {
  const found = await visit(slug);
  if (!found) notFound();
  await catchUp(found.coach);
  return getRuntime().publicPage(found.coach, found.owner, undefined, await isAdmin());
});
