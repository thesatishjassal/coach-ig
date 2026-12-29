"use client";

import { useSend } from "@/api";
import styles from "./AuthPage.module.css";
import { ErrorLine } from "./ErrorLine";
import { enter } from "./enter";

/** In place of the forms on the preview, where nothing can be kept. See src/lib/showcase.js. */
export function PreviewEntry() {
  const { send, busy, error } = useSend(enter);
  return (
    <>
      <p className={styles.description}>
        Sign-ups aren’t open yet. Try the sample account and change anything you like. Nothing is
        kept.
      </p>
      <ErrorLine>{error}</ErrorLine>
      <button
        className={styles.submit}
        disabled={busy}
        onClick={() => send("sample")}
        type="button"
      >
        {busy ? "Please wait…" : "Open the sample account"}
      </button>
    </>
  );
}
