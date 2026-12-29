import { BrandStyle } from "@/components/public/PageFrame";
import { PublicPage } from "@/components/public/PublicPage";
import { ReviewForm } from "@/components/public/ReviewForm";
import { VisitCounter } from "@/components/public/VisitCounter";
import { publicPageMetadata } from "@/lib/public-page";
import { loadPublicPage } from "@/server/public-page";

export async function generateMetadata({ params, searchParams }) {
  if ((await searchParams).review) return { title: "Leave a review", robots: { index: false } };
  const { slug } = await params;
  return publicPageMetadata(slug, await loadPublicPage(slug));
}

/** The coach's public page. No password, no client details. */
export default async function CoachPage({ params, searchParams }) {
  const { slug } = await params;
  const { review, payment_intent: paymentIntent } = await searchParams;
  const view = await loadPublicPage(slug);
  if (review) {
    return (
      <>
        <BrandStyle colour={view.page.brand} />
        <ReviewForm slug={slug} coach={view.name} reviewKey={review} />
      </>
    );
  }
  if (view.closed) {
    return (
      <>
        <BrandStyle colour={view.page.brand} />
        <main className="one">
          <h1>Opening soon</h1>
          <p>{view.name}’s page isn’t open yet.</p>
        </main>
      </>
    );
  }
  return (
    <>
      <VisitCounter slug={slug} />
      <PublicPage slug={slug} view={view} paymentIntent={paymentIntent} />
    </>
  );
}
