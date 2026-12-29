import { playfair, sourceSans } from "@/lib/fonts";

export const metadata = {
  title: { default: "Falcoon", template: "%s | Falcoon" },
  description: "Online booking and business tools for independent coaches.",
  robots: { index: false, follow: false },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function AuthLayout({ children }) {
  return (
    <html lang="en-GB" className={`${playfair.variable} ${sourceSans.variable}`}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
