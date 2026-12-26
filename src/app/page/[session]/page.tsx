import { LegacyScreen } from "@/components/LegacyScreen";
import { redirect } from "next/navigation";
import {
  getPublicPageData,
  getPublicPageMetadata,
} from "@/lib/public-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ session: string }>;
}) {
  const { session } = await params;
  return getPublicPageMetadata(undefined, session);
}

export default async function PublicSessionPage({
  params,
}: {
  params: Promise<{ session: string }>;
}) {
  const { session } = await params;
  const data = await getPublicPageData();
  if (
    !data.services?.some(
      (service) =>
        service.slug === session ||
        service.id === session ||
        service.old?.includes(session),
    )
  ) {
    redirect("/page");
  }
  return <LegacyScreen screen="public" />;
}
