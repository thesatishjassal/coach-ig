import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = {
  title: "Falcoon admin | Falcoon",
};

export default function AdminLoginPage() {
  return <AuthPage mode="admin" />;
}
