import { redirect } from "next/navigation";

/** Reviews live with the rest of the coach's page. */
export default async function ReviewsPage({ params }) {
  redirect(`/${(await params).slug}/profile?tab=reviews`);
}
