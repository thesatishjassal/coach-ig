import { AdminClientsScreen } from "@/components/admin/screens/AdminClientsScreen";

export const metadata = { title: "Clients" };

export default async function AdminClientsPage({ searchParams }) {
  return <AdminClientsScreen initialCoach={(await searchParams).coach} />;
}
