import { DashboardProvider } from "@/components/dashboard/DashboardProvider";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ThemeScript } from "@/components/ui/ThemeScript";
import { baskerville, hanken } from "@/lib/fonts";
import { SITE_URL } from "@/server/config";
import { drawnAt, loadDashboard } from "@/server/dashboard";
import { requireOwner } from "@/server/session";
import "@/styles/dashboard.css";

export const metadata = {
  title: { default: "Home · Falcoon", template: "%s · Falcoon" },
  robots: { index: false, follow: false },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function DashboardLayout({ children, params }) {
  const { slug } = await params;
  const { coach } = await requireOwner(slug);
  const state = loadDashboard(coach);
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
        <DashboardProvider
          slug={coach.slug}
          site={SITE_URL}
          initialState={state}
          initialNow={drawnAt()}
        >
          <DashboardShell>{children}</DashboardShell>
        </DashboardProvider>
      </body>
    </html>
  );
}
