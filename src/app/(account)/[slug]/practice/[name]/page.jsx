import { notFound } from "next/navigation";
import { PracticeScreen } from "@/components/account/PracticeScreen";
import { CONNECTIONS, isAccountLink } from "@/lib/account";
import { DEMO } from "@/server/config";
import { requireOwner } from "@/server/session";

export const metadata = { title: "Practice" };

/** Only in the demo on your own computer. */
export default async function PracticePage({ params }) {
  const { slug, name } = await params;
  if (!DEMO || !isAccountLink(name)) notFound();
  await requireOwner(slug);
  return (
    <PracticeScreen
      slug={slug}
      name={name}
      title={CONNECTIONS[name].title}
      tap={CONNECTIONS[name].tap}
    />
  );
}
