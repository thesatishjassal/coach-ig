import { PaymentsScreen } from "@/components/dashboard/screens/PaymentsScreen";
import { connectMessage } from "@/lib/account";
import { requireOwner } from "@/server/session";
import { accountView } from "@/server/setup";

export const metadata = { title: "Getting paid" };

export default async function PaymentsPage({ params, searchParams }) {
  const account = accountView(await requireOwner((await params).slug));
  return (
    <PaymentsScreen account={account} message={connectMessage(await searchParams, account.links)} />
  );
}
