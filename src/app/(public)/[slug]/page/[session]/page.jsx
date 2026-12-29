import { redirect } from "next/navigation";
import { PublicPage } from "@/components/public/PublicPage";
import { VisitCounter } from "@/components/public/VisitCounter";
import { findService, publicPageMetadata } from "@/lib/public-page";
import { loadPublicPage } from "@/server/public-page";

export async function generateMetadata({ params }) {
  const { slug, session } = await params;
  return publicPageMetadata(slug, await loadPublicPage(slug), decodeURIComponent(session));
}

/** One session's own page, to share or link to. */
export default async function SessionRoute({ params, searchParams }) {
  const { slug, session } = await params;
  const { payment_intent: paymentIntent } = await searchParams;
  const view = await loadPublicPage(slug);
  const service = view.closed ? undefined : findService(view.services, decodeURIComponent(session));
  /* a session that's gone: show the main page */
  if (view.closed || !service) redirect(`/${slug}/page`);
  return (
    <>
      <VisitCounter slug={slug} />
      <PublicPage slug={slug} view={view} serviceId={service.id} paymentIntent={paymentIntent} />
    </>
  );
}
