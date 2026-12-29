import { BusinessScreen } from "@/components/dashboard/screens/BusinessScreen";

export const metadata = { title: "Money" };

export default async function BusinessPage({ searchParams }) {
  const { show } = await searchParams;
  return <BusinessScreen initialFilter={show === "due" || show === "refunded" ? show : "all"} />;
}
