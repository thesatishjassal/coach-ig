import { MessagesScreen } from "@/components/dashboard/screens/MessagesScreen";
import { connectMessage } from "@/lib/account";
import { requireOwner } from "@/server/session";
import { accountView } from "@/server/setup";

export const metadata = { title: "Client messages" };

export default async function MessagesPage({ params, searchParams }) {
  const account = accountView(await requireOwner((await params).slug));
  return (
    <MessagesScreen account={account} message={connectMessage(await searchParams, account.links)} />
  );
}
