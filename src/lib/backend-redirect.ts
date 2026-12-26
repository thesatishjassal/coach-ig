import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

export async function followBackendRedirect(pathname: string) {
  const cookieHeader = (await cookies()).toString();
  const backendOrigin =
    process.env.FALCOON_API_URL || "http://127.0.0.1:4000";
  const response = await fetch(`${backendOrigin}${pathname}`, {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
    redirect: "manual",
    cache: "no-store",
  });
  const location = response.headers.get("location");
  if (location) {
    redirect(location);
  }
  if (response.status === 404) {
    notFound();
  }
}
