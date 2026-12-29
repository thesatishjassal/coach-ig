import { playfair, sourceSans } from "@/lib/fonts";
import { SITE_URL } from "@/server/config";
import "@/styles/public-page.css";

export const metadata = { metadataBase: new URL(SITE_URL) };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function PublicLayout({ children }) {
  return (
    <html
      lang="en-GB"
      className={`${playfair.variable} ${sourceSans.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>{children}</body>
    </html>
  );
}
