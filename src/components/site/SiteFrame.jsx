import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** The header and footer of Falcoon's own website. */
export function SiteFrame({ children }) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
