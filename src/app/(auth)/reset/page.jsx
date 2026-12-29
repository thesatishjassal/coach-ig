import { AuthPage } from "@/components/auth/AuthPage";

export const metadata = { title: "Choose a new password" };

/** The secret part of the link is after the #, so it never reaches a server log. */
export default function ResetPage() {
  return <AuthPage mode="reset" />;
}
