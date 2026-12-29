"use client";

import { usePublicPage } from "../PublicPageProvider";
import { BrandStyle } from "./BrandStyle";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function PageFrame({ service, children }) {
  const { view } = usePublicPage();
  return (
    <>
      <BrandStyle colour={view.page.brand} />
      <Header service={service} />
      <main className="mainp">{children}</main>
      <Footer />
    </>
  );
}
