import { LegacyScreen } from "@/components/LegacyScreen";
import { getPublicPageMetadata } from "@/lib/public-page";

export async function generateMetadata() {
  return getPublicPageMetadata();
}

export default function PublicCoachPage() {
  return <LegacyScreen screen="public" />;
}
