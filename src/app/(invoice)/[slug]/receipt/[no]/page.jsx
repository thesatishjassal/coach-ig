import { notFound } from "next/navigation";
import { ReceiptPaper } from "@/components/invoice/ReceiptPaper";
import { billingOf, receiptOf } from "@/lib/domain/billing";
import { dayOf } from "@/lib/domain/booking";
import { drawnAt } from "@/server/dashboard";
import { requireOwner } from "@/server/session";

export const metadata = { title: "Receipt" };

/** Only the coach it belongs to can open it. */
export default async function ReceiptPage({ params, searchParams }) {
  const { slug, no } = await params;
  const { embed } = await searchParams;
  const { coach } = await requireOwner(slug);
  const { account } = coach.look();
  const receipt = receiptOf(account, no, dayOf(drawnAt(), account.timezone));
  if (!receipt) notFound();
  return <ReceiptPaper receipt={receipt} details={billingOf(account).details} embedded={!!embed} />;
}
