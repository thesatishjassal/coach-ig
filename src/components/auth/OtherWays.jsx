"use client";

import Image from "next/image";
import { useSend } from "@/api";
import styles from "./AuthPage.module.css";
import { ErrorLine } from "./ErrorLine";
import { enter } from "./enter";

/** Google, and the sample account while it's switched on. */
export function OtherWays({ google, sample }) {
  const { send, busy, error } = useSend(enter);
  if (!google && !sample) return null;
  return (
    <>
      <p className={styles.or}>or</p>
      {google && (
        <form action="/auth/google" method="get">
          <button className={styles.other} type="submit">
            <Image alt="" height={18} src="/logos/google.svg" width={18} />
            Continue with Google
          </button>
        </form>
      )}
      {sample && (
        <button
          className={styles.other}
          disabled={busy}
          onClick={() => send("sample")}
          type="button"
        >
          Try the sample account
        </button>
      )}
      <ErrorLine>{error}</ErrorLine>
    </>
  );
}
