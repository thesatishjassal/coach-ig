import { AuthPage } from "@/components/auth/AuthPage";
import { openAccounts, signInOptions, skipIfSignedIn } from "@/server/sign-in-options";

export const metadata = { title: "Create your account" };

export default async function RegisterPage() {
  await skipIfSignedIn();
  return <AuthPage mode="register" {...signInOptions()} open={await openAccounts()} />;
}
