import { LegacyScreen } from "@/components/LegacyScreen";
import { followBackendRedirect } from "@/lib/backend-redirect";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CoachDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await followBackendRedirect(`/${slug}/`);
  return <LegacyScreen screen="dashboard" baseHref={`/${slug}/`} />;
}
