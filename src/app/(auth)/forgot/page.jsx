import { AuthPage } from "@/components/auth/AuthPage";
import { skipIfSignedIn } from "@/server/sign-in-options";

export const metadata = { title: "Reset your password" };

export default async function ForgotPage() {
  await skipIfSignedIn();
  return <AuthPage mode="forgot" />;
}
