"use client";

import { shortDay } from "./days";
import { usePublicPage } from "./PublicPageProvider";

/** The soonest a visitor could be seen, whichever session it is. */
export function useSoonest() {
  const { view, open, nextFree, book } = usePublicPage();
  const service = open ? view.services.find((s) => nextFree(s)) : undefined;
  const next = service && nextFree(service);
  if (!service || !next) return null;
  return {
    label: `${shortDay(next.day)}, ${next.time}`,
    pick: () => book({ serviceId: service.id, choose: true, ...next }),
  };
}
