import { MeetingsScreen } from "@/components/dashboard/screens/MeetingsScreen";
import { connectMessage } from "@/lib/account";
import { requireOwner } from "@/server/session";
import { accountView } from "@/server/setup";

export const metadata = { title: "Meetings" };

export default async function MeetingsPage({ params, searchParams }) {
  const account = accountView(await requireOwner((await params).slug));
  return (
    <MeetingsScreen account={account} message={connectMessage(await searchParams, account.links)} />
  );
}
