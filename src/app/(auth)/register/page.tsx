import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { followBackendRedirect } from "@/lib/backend-redirect";

export const metadata: Metadata = {
  title: "Create your account | Falcoon",
};

export default async function RegisterPage() {
  await followBackendRedirect("/register");
  return <AuthPage mode="register" />;
}
