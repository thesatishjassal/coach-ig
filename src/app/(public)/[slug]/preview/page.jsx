import { notFound } from "next/navigation";
import { PagePreview } from "@/components/public/PagePreview";
import { loadPublicPage } from "@/server/public-page";
import { requireOwner } from "@/server/session";

export const metadata = { title: "Preview", robots: { index: false } };

/** Shown in a frame on the coach's profile. */
export default async function PreviewPage({ params }) {
  const { slug } = await params;
  await requireOwner(slug);
  const view = await loadPublicPage(slug);
  if (view.closed) notFound();
  return <PagePreview slug={slug} initial={view} />;
}
