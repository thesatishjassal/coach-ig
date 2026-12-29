import { redirect } from "next/navigation";
import { screenFor } from "@/lib/account";

/** Coming back from connecting an account: on to the screen where that account belongs. */
export default async function ConnectedPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  redirect(`/${slug}/${screenFor(query.connected ?? query.from)}?${new URLSearchParams(query)}`);
}
