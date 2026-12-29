import { SiteFrame } from "@/components/site/SiteFrame";
import { playfair, sourceSans } from "@/lib/fonts";
import { SITE_URL } from "@/server/config";
import "@/styles/site.css";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Falcoon | Booking pages for coaches", template: "%s | Falcoon" },
  description: "A booking page, payments and reminders for coaches who work one to one.",
  openGraph: { siteName: "Falcoon", type: "website", images: ["/photos/online-session.jpg"] },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function SiteLayout({ children }) {
  return (
    <html lang="en-GB" className={`${playfair.variable} ${sourceSans.variable}`}>
      <body>
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  );
}
