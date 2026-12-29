"use client";

import { usePublicPage } from "../PublicPageProvider";

const MENU = [
  ["sessions", "Sessions"],
  ["about", "About"],
  ["reviews", "Reviews"],
  ["faqs", "Questions"],
];

/** Only the parts that are on the page. */
export function useMenu() {
  const { services, page } = usePublicPage().view;
  return MENU.filter(
    ([key]) =>
      page.sections.includes(key) && (key === "sessions" ? services.length : page[key].length) > 0,
  );
}
