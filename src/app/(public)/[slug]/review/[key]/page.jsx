import { BrandStyle } from "@/components/public/frame/BrandStyle";
import { ReviewForm } from "@/components/public/ReviewForm";
import { loadPublicPage } from "@/server/public-page";

export const metadata = { title: "Leave a review", robots: { index: false } };

/** From the private link a coach sends after a session. Each link works once. */
export default async function ReviewPage({ params }) {
  const { slug, key } = await params;
  const { name, page } = loadPublicPage(slug);
  return (
    <>
      <BrandStyle colour={page.brand} />
      <ReviewForm slug={slug} coach={name} reviewKey={key} />
    </>
  );
}
