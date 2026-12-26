import { LegacyScreen } from "@/components/LegacyScreen";
import { followBackendRedirect } from "@/lib/backend-redirect";

export default async function AdminPage() {
  await followBackendRedirect("/admin");
  return <LegacyScreen screen="admin" />;
}
