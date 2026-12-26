import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieHeader = (await cookies()).toString();
  const backendOrigin =
    process.env.FALCOON_API_URL || "http://127.0.0.1:4000";
  const response = await fetch(`${backendOrigin}/`, {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
    redirect: "manual",
    cache: "no-store",
  });

  redirect(response.headers.get("location") || "/login");
}
