"use client";

import { useSend } from "@/api";
import styles from "./AuthPage.module.css";
import { ErrorLine } from "./ErrorLine";
import { enter } from "./enter";

/** One tap in, with no password. Only on your own computer, with FALCOON_OPEN_LOGIN=1. */
export function OpenAccounts({ mode, accounts }) {
  const { send, busy, error } = useSend(enter);
  return (
    <div className={styles.form}>
      {mode === "login" ? (
        accounts.map(({ slug, name }) => (
          <button
            key={slug}
            className={styles.other}
            disabled={busy}
            onClick={() => send("open", slug)}
            type="button"
          >
            {name} <small>{slug}</small>
          </button>
        ))
      ) : (
        <button className={styles.submit} disabled={busy} onClick={() => send(mode)} type="button">
          {mode === "admin" ? "Open founder dashboard" : "Start a new page"}
        </button>
      )}
      {mode === "login" && !accounts.length && <p>No accounts yet. Sign up first.</p>}
      <ErrorLine>{error}</ErrorLine>
      <p className={styles.agree}>No password needed on this computer for now.</p>
    </div>
  );
}
