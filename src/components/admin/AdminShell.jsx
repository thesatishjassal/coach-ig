"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FalcoonLogo } from "@/components/ui/FalcoonLogo";
import { Icon } from "@/components/ui/Icon";
import { logOutAdmin } from "@/lib/browser";
import { setTheme, THEMES, useTheme } from "@/lib/theme";
import { AdminPanel } from "./panels/AdminPanel";
import { useAdmin } from "./AdminProvider";

const NAV = [
  ["/admin", "Home", "today"],
  ["/admin/approvals", "Approvals", "check"],
  ["/admin/coaches", "Coaches", "coaches"],
  ["/admin/clients", "Clients", "clients"],
  ["/admin/payments", "Payments", "business"],
  ["/admin/activity", "Activity", "clock"],
];

/** Steps through light, dark and match device. */
function useNextTheme() {
  const theme = useTheme();
  const index = THEMES.findIndex(([key]) => key === theme);
  return { label: THEMES[index][1], next: () => setTheme(THEMES[(index + 1) % THEMES.length][0]) };
}

export function AdminShell({ children }) {
  const { view, message, run } = useAdmin();
  const pathname = usePathname();
  const theme = useNextTheme();
  const waiting = view.waiting.length;
  const logOut = () => run(logOutAdmin);

  return (
    <>
      <div className="shell founder">
        <nav className="side" aria-label="Main">
          <Link className="who" href="/admin">
            <FalcoonLogo light />
            <small>Founder</small>
          </Link>
          {NAV.map(([path, label, icon]) => {
            const here = path === "/admin" ? pathname === path : pathname.startsWith(path);
            return (
              <Link key={path} href={path} aria-current={here ? "page" : undefined}>
                <Icon name={icon} />
                <span>{label}</span>
                {path === "/admin/approvals" && waiting > 0 && (
                  <span className="count" aria-label={`${waiting} waiting for approval`}>
                    {waiting}
                  </span>
                )}
              </Link>
            );
          })}
          <button type="button" className="themeb" onClick={theme.next}>
            <Icon name="theme" />
            <span>{theme.label}</span>
          </button>
          <button type="button" className="themeb out" onClick={logOut}>
            <Icon name="logout" />
            <span>Log out</span>
          </button>
        </nav>
        <header className="topbar">
          <b className="who">
            <FalcoonLogo height={34} light />
          </b>
          <button
            type="button"
            className="ico"
            aria-label={`Colours: ${theme.label}`}
            onClick={theme.next}
          >
            <Icon name="theme" />
          </button>
          <button type="button" className="ico" aria-label="Log out" onClick={logOut}>
            <Icon name="logout" />
          </button>
        </header>
        <main id="main" className="adm" tabIndex={-1}>
          {children}
        </main>
      </div>
      <AdminPanel />
      <div className="corner" role="status" aria-live="polite">
        {message && <p className="said">{message}</p>}
      </div>
    </>
  );
}
