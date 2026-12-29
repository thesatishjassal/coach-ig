import { notFound, redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/AuthPage";
import { adminEnabled, isAdmin } from "@/server/session";
import { openAccounts } from "@/server/sign-in-options";

export const metadata = { title: "Founder log in" };

/* Decided on every visit, never at build time: this checks who is asking. */
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (!adminEnabled()) notFound();
  if (await isAdmin()) redirect("/admin");
  return <AuthPage mode="admin" open={await openAccounts()} />;
}
