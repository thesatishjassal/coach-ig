"use client";

import { usePathname, useRouter } from "next/navigation";
import { useDashboard } from "../../DashboardProvider";

/** After saving something about the page, show the profile with the right tab open. */
export function useShowProfile() {
  const { slug, closePanel } = useDashboard();
  const pathname = usePathname();
  const router = useRouter();
  return (tab) => {
    const profile = `/${slug}/profile`;
    const url = tab ? `${profile}?tab=${tab}` : profile;
    closePanel();
    if (pathname !== profile) router.push(url);
    else if (tab) window.history.replaceState(null, "", url);
  };
}
