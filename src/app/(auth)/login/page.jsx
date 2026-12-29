import { AuthPage } from "@/components/auth/AuthPage";
import { openAccounts, signInOptions, skipIfSignedIn } from "@/server/sign-in-options";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  await skipIfSignedIn();
  return <AuthPage mode="login" {...signInOptions()} open={await openAccounts()} />;
}
