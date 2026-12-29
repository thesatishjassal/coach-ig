import { notFound } from "next/navigation";
import { InvoicePaper } from "@/components/invoice/InvoicePaper";
import { catchUp } from "@/server/catch-up";
import { getRuntime } from "@/server/runtime";

/** The key in the address is long and random, so only people with the link can open it. */
async function load({ params, searchParams }) {
  const { slug, key } = await params;
  const { credit, embed } = await searchParams;
  const coach = getRuntime().bySlug(slug);
  await catchUp(coach);
  const state = coach?.read();
  const booking = state?.bookings.find((b) => b.invoice?.key === key);
  if (!state || !booking) notFound();
  return { state, booking, credit: credit ? booking.credit : undefined, embed: !!embed };
}

export async function generateMetadata(props) {
  const { booking, credit } = await load(props);
  return { title: credit ? `Credit note ${credit.no}` : `Invoice ${booking.invoice.no}` };
}

export default async function InvoicePage(props) {
  const { state, booking, credit, embed } = await load(props);
  return (
    <InvoicePaper
      booking={booking}
      credit={credit}
      brand={state.page.brand}
      timezone={state.account.timezone}
      embedded={embed}
    />
  );
}
