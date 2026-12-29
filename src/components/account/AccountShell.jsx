"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { logOut } from "@/lib/api";
import { AccountProvider, errorText, useAccount } from "./AccountProvider";

function Header() {
  const { account, tell } = useAccount();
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
          <button type="button" onClick={() => logOut().catch((error) => tell(errorText(error)))}>
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}

/** The frame around setup. */
export function AccountShell({ initial, message = "", children }) {
  const [said, setSaid] = useState(message);
  const timer = useRef(undefined);

  const tell = useCallback((text) => {
    setSaid(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(""), 6000);
  }, []);

  useEffect(() => {
    if (!message) return;
    /* so reloading doesn't say it again */
    window.history.replaceState(null, "", window.location.pathname);
    timer.current = setTimeout(() => setSaid(""), 6000);
    return () => clearTimeout(timer.current);
  }, [message]);

  return (
    <AccountProvider initial={initial} tell={tell}>
      <Header />
      <main className="mid">{children}</main>
      <p className="said" role="status" aria-live="polite">
        {said}
      </p>
    </AccountProvider>
  );
}
