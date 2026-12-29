import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getRuntime } from "./runtime";

/**
 * The public page as every visitor sees it. Nothing about who is asking goes into it, so one copy can
 * be kept and handed to everyone. Shared by the page and its title, so it's worked out once.
 */
export const loadPublicPage = cache((slug) => {
  const { bySlug, publicPage } = getRuntime();
  const coach = bySlug(slug);
  if (!coach) notFound();
  return publicPage(coach);
});
