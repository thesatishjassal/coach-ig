import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { followBackendRedirect } from "@/lib/backend-redirect";

export const metadata: Metadata = {
  title: "Reset your password | Falcoon",
};

export default async function ForgotPasswordPage() {
  await followBackendRedirect("/forgot");
  return <AuthPage mode="forgot" />;
}
