import { playfair, sourceSans } from "@/lib/fonts";

export const metadata = { robots: { index: false, follow: false } };
export const viewport = { width: "device-width", initialScale: 1 };

export default function InvoiceLayout({ children }) {
  return (
    <html lang="en-GB" className={`${playfair.variable} ${sourceSans.variable}`}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
