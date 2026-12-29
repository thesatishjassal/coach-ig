"use client";

import { BrandStyle } from "./frame/BrandStyle";
import { usePublicPage } from "./PublicPageProvider";

/** What visitors see until the page is open. */
export function OpeningSoon() {
  const { view } = usePublicPage();
  return (
    <>
      <BrandStyle colour={view.page.brand} />
      <main className="one">
        <h1>Opening soon</h1>
        <p>{view.name}’s page isn’t open yet.</p>
      </main>
    </>
  );
}
