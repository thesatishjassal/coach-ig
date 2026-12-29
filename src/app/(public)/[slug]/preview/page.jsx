import { PagePreview } from "@/components/public/PagePreview";
import { getRuntime } from "@/server/runtime";
import { requireOwner } from "@/server/session";

export const metadata = { title: "Preview", robots: { index: false } };

/** Shown in a frame on the coach's profile. */
export default async function PreviewPage({ params }) {
  const { slug } = await params;
  const { coach } = await requireOwner(slug);
  return <PagePreview slug={slug} initial={getRuntime().publicPage(coach, { owner: true })} />;
}
