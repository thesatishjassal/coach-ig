"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useMessage } from "@/components/ui/use-message";
import { logOut } from "@/lib/browser";
import { AccountProvider, useAccount } from "./AccountProvider";

function Header({ onLogOut }) {
  const { account } = useAccount();
  const base = `/${account.slug}`;
  return (
    <header className="top">
      <div>
        <Link className="mark" href={base}>
          {account.business || account.name}
        </Link>
        <nav aria-label="Account">
          {/* nothing to wander off to until the page is finished */}
          {account.page.published && <Link href={base}>Dashboard</Link>}
          <button type="button" onClick={onLogOut}>
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}

/** The frame around setup. */
export function AccountShell({ initial, message: first, children }) {
  const { message, tell, run } = useMessage(6000, first);
  useEffect(() => {
    /* so reloading doesn't say it again */
    if (first) window.history.replaceState(null, "", window.location.pathname);
  }, [first]);

  return (
    <AccountProvider initial={initial} tell={tell}>
      <Header onLogOut={() => run(logOut)} />
      <main className="mid">{children}</main>
      <p className="said" role="status" aria-live="polite">
        {message}
      </p>
    </AccountProvider>
  );
}
