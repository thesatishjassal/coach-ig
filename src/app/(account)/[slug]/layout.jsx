import { ThemeScript } from "@/components/ui/ThemeScript";
import { hanken, playfair } from "@/lib/fonts";
import "@/styles/account.css";

export const metadata = {
  title: { default: "Falcoon", template: "%s | Falcoon" },
  robots: { index: false, follow: false },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function AccountLayout({ children }) {
  return (
    <html
      lang="en-GB"
      className={`${playfair.variable} ${hanken.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
