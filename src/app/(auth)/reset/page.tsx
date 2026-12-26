import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = {
  title: "Choose a new password | Falcoon",
};

export default function ResetPasswordPage() {
  return <AuthPage mode="reset" />;
}
