import { LegacyScreen } from "@/components/LegacyScreen";
import { getPublicPageMetadata } from "@/lib/public-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return getPublicPageMetadata(slug);
}

export default async function PublicCoachPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <LegacyScreen screen="public" baseHref={`/${slug}/`} />;
}
