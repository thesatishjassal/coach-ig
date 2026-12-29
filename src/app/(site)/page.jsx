import { HomePage } from "@/components/site/HomePage";
import { skipIfSignedIn } from "@/server/sign-in-options";

/** The front door. A coach who is signed in goes straight to their dashboard. */
export default async function RootPage() {
  await skipIfSignedIn();
  return <HomePage />;
}
