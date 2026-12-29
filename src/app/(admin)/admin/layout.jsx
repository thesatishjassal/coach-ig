import { notFound, redirect } from "next/navigation";
import { AdminProvider } from "@/components/admin/AdminProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { ThemeScript } from "@/components/ui/ThemeScript";
import { baskerville, hanken } from "@/lib/fonts";
import { drawnAt } from "@/server/dashboard";
import { getRuntime } from "@/server/runtime";
import { adminEnabled, isAdmin } from "@/server/session";
import "@/styles/dashboard.css";

export const metadata = {
  title: { default: "Home | Falcoon founder", template: "%s | Falcoon founder" },
  robots: { index: false, follow: false },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#241f1c",
};

/* Decided on every visit, never at build time: this checks who is asking. */
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <html
      lang="en-GB"
      className={`${hanken.variable} ${baskerville.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <AdminProvider initialState={getRuntime().admin.state()} initialNow={drawnAt()}>
          <AdminShell>{children}</AdminShell>
        </AdminProvider>
      </body>
    </html>
  );
}
