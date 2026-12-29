import { redirect } from "next/navigation";
import { PublicPage } from "@/components/public/PublicPage";
import { findService, publicPageMetadata } from "@/lib/public-page";
import { loadPublicPage } from "@/server/public-page";

/* kept for a minute, like the main page */
export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }) {
  const { slug, session } = await params;
  return publicPageMetadata(slug, loadPublicPage(slug), decodeURIComponent(session));
}

/** One session's own page, to share or link to. */
export default async function SessionRoute({ params }) {
  const { slug, session } = await params;
  const view = loadPublicPage(slug);
  const key = decodeURIComponent(session);
  /* a session that's gone: show the main page */
  if (!view.closed && !findService(view.services, key)) redirect(`/${slug}/page`);
  return <PublicPage slug={slug} view={view} session={key} />;
}
