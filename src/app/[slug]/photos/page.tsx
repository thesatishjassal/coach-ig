import { LegacyScreen } from "@/components/LegacyScreen";
import { followBackendRedirect } from "@/lib/backend-redirect";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CoachPhotosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await followBackendRedirect(`/${slug}/photos`);
  return <LegacyScreen screen="account" baseHref={`/${slug}/`} />;
}
