"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { pageNotice } from "@/lib/page-status";
import { SHOWCASE } from "@/lib/showcase";
import { useDashboard } from "./DashboardProvider";
import { DashboardPanel } from "./DashboardPanel";
import { NotificationCorner } from "./NotificationCorner";

/** What a coach opens every day. Anything set once is in Settings. */
const NAV = [
  { path: "", name: "today", label: "Home", icon: "today" },
  { path: "/calendar", name: "calendar", label: "Calendar", icon: "calendar" },
  { path: "/clients", name: "clients", label: "Clients", icon: "clients" },
  { path: "/business", name: "sales", label: "Money", icon: "business" },
  { path: "/profile", name: "page", label: "My page", icon: "page" },
  { path: "/settings", name: "settings", label: "Settings", icon: "settings" },
];

/** Screens opened from Settings. */
const IN_SETTINGS = {
  "/payments": "Getting paid",
  "/meetings": "Meetings",
  "/automations": "Client messages",
  "/plan": "Plan and billing",
};

export function DashboardShell({ children }) {
  const { slug, state, view, openPanel } = useDashboard();
  const pathname = usePathname();
  const base = `/${slug}`;
  const here = pathname.slice(base.length).replace(/\/$/, "");
  const name = state.account.business || state.account.name;
  const inSettings = IN_SETTINGS[here];
  const { unread } = view;
  const notice = pageNotice({ status: state.status, published: state.page.published });
  const title =
    inSettings ??
    (here === "/notifications" ? "Notifications" : NAV.find((item) => item.path === here)?.label) ??
    "Home";

  useEffect(() => {
    document.title = `${unread ? `(${unread}) ` : ""}${title} · Falcoon`;
  }, [unread, title]);

  const count = unread > 0 && (
    <span className="count">
      {unread}
      <span className="vh"> unread</span>
    </span>
  );
  const bell = (
    <Link
      className="ico bell"
      href={`${base}/notifications`}
      aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      aria-current={here === "/notifications" ? "page" : undefined}
    >
      <Icon name="notifications" />
      {count}
    </Link>
  );
  const item = ({ path, name: key, label, icon }) => (
    <Link
      key={key}
      href={base + path}
      className={`n-${key}`}
      aria-current={
        path === here ? "page" : path === "/settings" && inSettings ? "true" : undefined
      }
    >
      {key === "page" ? (
        <Avatar
          name={state.account.name}
          photo={state.page.photo}
          position={state.page.photoPosition}
          size="sm"
        />
      ) : (
        <Icon name={icon} />
      )}
      <span>{label}</span>
    </Link>
  );

  return (
    <div className="shell">
      <nav className="side" aria-label="Main">
        <div className="sidetop">
          <Link className="who" href={base}>
            {name}
          </Link>
          {bell}
        </div>
        {NAV.slice(0, 2).map(item)}
        <button className="make" type="button" onClick={() => openPanel({ kind: "create" })}>
          <i>
            <Icon name="plus" />
          </i>
          <span>Add</span>
        </button>
        {NAV.slice(2).map(item)}
      </nav>

      <header className="topbar">
        <b className="who">{name}</b>
        {bell}
        <Link
          className="ico"
          href={`${base}/settings`}
          aria-label="Settings"
          aria-current={here === "/settings" ? "page" : undefined}
        >
          <Icon name="settings" />
        </Link>
      </header>

      <main id="main" tabIndex={-1}>
        {SHOWCASE && !here && (
          <p className="paused">
            <b>This is the sample account.</b> Change anything you like. Nothing is kept.
          </p>
        )}
        {notice && ["", "/profile"].includes(here) && (
          <p className="paused">
            <b>{notice.title}</b> {notice.text}{" "}
            {notice.link && here !== `/${notice.link[0]}` && (
              <Link href={`${base}/${notice.link[0]}`}>{notice.link[1]}</Link>
            )}
          </p>
        )}
        {inSettings && (
          <div className="home">
            <Link className="text back" href={`${base}/settings`}>
              <Icon name="left" />
              Settings
            </Link>
          </div>
        )}
        {children}
      </main>

      <DashboardPanel />
      <NotificationCorner onNotificationsScreen={here === "/notifications"} />
    </div>
  );
}
