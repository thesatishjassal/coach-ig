import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { followBackendRedirect } from "@/lib/backend-redirect";

export const metadata: Metadata = {
  title: "Log in | Falcoon",
};

export default async function LoginPage() {
  await followBackendRedirect("/login");
  return <AuthPage mode="login" />;
}
