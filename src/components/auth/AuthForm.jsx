"use client";

import Link from "next/link";
import { useState } from "react";
import { useSend } from "@/api";
import styles from "./AuthPage.module.css";
import { ErrorLine } from "./ErrorLine";
import { OtherWays } from "./OtherWays";
import { PasswordField } from "./PasswordField";
import { enter } from "./enter";
import { useLinkToken } from "./use-link-token";

const BUTTONS = {
  login: "Log in",
  register: "Sign up",
  forgot: "Send link",
  reset: "Save password",
  admin: "Log in",
};

/** The form itself. Each mode asks only for what it needs. */
export function AuthForm({ mode, google, sample }) {
  const link = useLinkToken(mode);
  const { send, busy, error } = useSend((details) => enter(mode, details));
  const [sent, setSent] = useState(false);
  const noLink = mode === "reset" && !link.token;

  async function submit(event) {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget));
    const token = link.use();
    const answer = await send(mode === "reset" ? { ...details, token } : details);
    if (answer?.sent) setSent(true);
  }

  if (sent) {
    return (
      <p className={styles.success} role="status">
        If that email has an account, a link is on its way. Check your spam folder too.
      </p>
    );
  }
  return (
    <>
      {mode === "forgot" && (
        <p className={styles.description}>Enter your email and we’ll send you a link.</p>
      )}
      <form className={styles.form} onSubmit={submit}>
        {mode === "register" && (
          <input
            aria-label="Your name"
            autoComplete="name"
            maxLength={80}
            name="name"
            placeholder="Your name"
            required
          />
        )}
        {mode !== "admin" && mode !== "reset" && (
          <input
            aria-label="Email"
            autoComplete={mode === "register" ? "email" : "username"}
            name="email"
            placeholder="Email"
            required
            type="email"
          />
        )}
        {mode !== "forgot" && (
          <PasswordField isNew={mode === "register" || mode === "reset"} disabled={noLink} />
        )}
        <ErrorLine>{error || link.problem}</ErrorLine>
        <button className={styles.submit} disabled={busy || noLink} type="submit">
          {busy ? "Please wait…" : BUTTONS[mode]}
        </button>
      </form>
      {mode === "register" && (
        <p className={styles.agree}>
          By signing up you agree to our <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy</Link>.
        </p>
      )}
      <OtherWays google={google} sample={sample} />
      {mode === "login" && (
        <Link className={styles.forgot} href="/forgot">
          Forgot password?
        </Link>
      )}
    </>
  );
}
