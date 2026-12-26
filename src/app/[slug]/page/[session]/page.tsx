import { LegacyScreen } from "@/components/LegacyScreen";
import { redirect } from "next/navigation";
import {
  getPublicPageData,
  getPublicPageMetadata,
} from "@/lib/public-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; session: string }>;
}) {
  const { slug, session } = await params;
  return getPublicPageMetadata(slug, session);
}

export default async function PublicSessionPage({
  params,
}: {
  params: Promise<{ slug: string; session: string }>;
}) {
  const { slug, session } = await params;
  const data = await getPublicPageData(slug);
  if (
    !data.services?.some(
      (service) =>
        service.slug === session ||
        service.id === session ||
        service.old?.includes(session),
    )
  ) {
    redirect(`/${slug}/page`);
  }
  return <LegacyScreen screen="public" baseHref={`/${slug}/`} />;
}
