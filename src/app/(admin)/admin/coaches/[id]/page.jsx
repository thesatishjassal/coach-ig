import { CoachScreen } from "@/components/admin/screens/CoachScreen";

export const metadata = { title: "Coach" };

export default async function CoachPage({ params }) {
  return <CoachScreen id={(await params).id} />;
}
