import { PublicPage } from "@/components/public/PublicPage";
import { publicPageMetadata } from "@/lib/public-page";
import { loadPublicPage } from "@/server/public-page";

/* One copy is kept for a minute and handed to everyone, so a busy day doesn't redraw it each time.
   The browser looks for anything newer by itself, and free times are checked again on booking. */
export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return publicPageMetadata(slug, loadPublicPage(slug));
}

/** The coach's public page. No password, no client details. */
export default async function CoachPage({ params }) {
  const { slug } = await params;
  return <PublicPage slug={slug} view={loadPublicPage(slug)} />;
}
