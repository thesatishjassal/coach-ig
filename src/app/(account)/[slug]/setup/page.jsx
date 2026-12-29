import { AccountShell } from "@/components/account/AccountShell";
import { SetupScreen } from "@/components/account/SetupScreen";
import { connectMessage, setupStep } from "@/lib/account";
import { requireOwner } from "@/server/session";
import { accountView } from "@/server/setup";

export const metadata = { title: "Set up" };

export default async function SetupPage({ params, searchParams }) {
  const account = accountView(await requireOwner((await params).slug));
  const result = await searchParams;
  return (
    <AccountShell initial={account} message={connectMessage(result, account.links)}>
      <SetupScreen initialStep={setupStep(result)} />
    </AccountShell>
  );
}
