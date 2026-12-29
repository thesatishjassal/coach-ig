"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { parseAuthHash } from "@/lib/auth-form";
import styles from "./AuthPage.module.css";

function subscribeToHashChange(onChange) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getHashSnapshot() {
  return window.location.hash;
}

function getServerHashSnapshot() {
  return "";
}

const copy = {
  login: { title: "Log in", button: "Log in" },
  register: { title: "Create your account", button: "Sign up" },
  forgot: {
    title: "Forgot password?",
    description: "Enter your email and we’ll send you a link.",
    button: "Send link",
  },
  reset: { title: "Choose a new password", button: "Save password" },
  admin: { title: "Founder log in", button: "Log in" },
  /* in place of login and register, see src/lib/showcase.js */
  preview: {
    title: "Look around Falcoon",
    description:
      "Sign-ups aren’t open yet. Try the sample account and change anything you like. Nothing is kept.",
    button: "Open the sample account",
  },
};

const PHOTOS = {
  desk: {
    src: "/photos/coach-desk.jpg",
    alt: "A teacher at a desk with a laptop, talking to someone",
    at: "56% 50%",
  },
  call: {
    src: "/photos/video-call.jpg",
    alt: "Someone on a video call at a long wooden table",
    at: "78% 50%",
  },
};

function isAuthResponse(value) {
  if (typeof value !== "object" || value === null) return false;
  const result = value;
  return (
    (result.error === undefined || typeof result.error === "string") &&
    (result.go === undefined || typeof result.go === "string") &&
    (result.sent === undefined || typeof result.sent === "boolean")
  );
}

async function postAuth(endpoint, payload) {
  let response;
  try {
    response = await fetch(`/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Couldn’t reach Falcoon. Check your connection and try again.");
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("Falcoon returned an unreadable response. Please try again.");
  }
  if (!isAuthResponse(body)) {
    throw new Error("Falcoon returned an unexpected response. Please try again.");
  }
  if (!response.ok) {
    throw new Error(body.error || "We couldn’t complete that request. Please try again.");
  }
  return body;
}

/** The dashboard has its own layout and styles, so signing in is a full page load. */
function goTo(path, problem) {
  if (!path?.startsWith("/") || path.startsWith("//")) throw new Error(problem);
  window.location.assign(path);
}

export function AuthPage({ mode, google, sample, preview, open: accounts }) {
  const [error, setError] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [savedResetToken, setSavedResetToken] = useState("");
  const hash = useSyncExternalStore(subscribeToHashChange, getHashSnapshot, getServerHashSnapshot);
  const fragment =
    mode === "login" || mode === "reset" ? parseAuthHash(mode, hash) : { token: "", error: "" };
  const resetToken = fragment.token || savedResetToken;
  const fragmentError = mode === "reset" && resetToken ? "" : fragment.error;
  const { title, description, button } = copy[preview ? "preview" : mode];
  const photo = mode === "register" ? PHOTOS.call : PHOTOS.desk;

  async function submit(event) {
    event.preventDefault();
    const payload = {};
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value === "string") payload[key] = value;
    });
    if (mode === "reset") {
      payload.token = resetToken;
      setSavedResetToken(resetToken);
    }
    if ((mode === "login" || mode === "reset") && window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }
    setError("");
    setBusy(true);

    try {
      const response = await postAuth(mode, payload);
      if (mode === "forgot") {
        setSent(true);
        return;
      }
      goTo(response.go, "Falcoon couldn’t finish signing you in. Please try again.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "We couldn’t reach Falcoon. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function enter(endpoint, payload, problem) {
    setError("");
    setBusy(true);
    try {
      const response = await postAuth(endpoint, payload);
      goTo(response.go, problem);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : problem);
    } finally {
      setBusy(false);
    }
  }

  const openSample = () =>
    enter("sample", {}, "Falcoon couldn’t open the sample account. Please try again.");
  const openWith = (endpoint, payload) =>
    enter(endpoint, payload, "Falcoon couldn’t open that. Please try again.");

  const newPassword = mode === "register" || mode === "reset";
  const passwordLabel = newPassword ? "Password (8 characters or more)" : "Password";
  const problem = error || fragmentError;

  return (
    <div className={`${styles.page} ${mode === "admin" ? styles.founder : ""}`}>
      {mode !== "admin" && (
        <div className={styles.photo}>
          <Image
            src={photo.src}
            alt={photo.alt}
            style={{ objectPosition: photo.at }}
            fill
            preload
            sizes="(max-width: 860px) 1px, 50vw"
          />
        </div>
      )}

      <main className={styles.main}>
        <div className={styles.box}>
          <Link className={styles.brand} href="/">
            Falcoon
          </Link>
          <h1>{title}</h1>

          {sent ? (
            <p className={styles.success} role="status">
              If that email has an account, a link is on its way. Check your spam folder too.
            </p>
          ) : preview ? (
            <>
              <p className={styles.description}>{description}</p>
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
              <button className={styles.submit} disabled={busy} onClick={openSample} type="button">
                {busy ? "Please wait…" : button}
              </button>
            </>
          ) : accounts ? (
            <div className={styles.form}>
              {mode === "login" ? (
                accounts.map(({ slug, name }) => (
                  <button
                    key={slug}
                    className={styles.other}
                    disabled={busy}
                    onClick={() => openWith("open", { slug })}
                    type="button"
                  >
                    {name} <small>{slug}</small>
                  </button>
                ))
              ) : (
                <button
                  className={styles.submit}
                  disabled={busy}
                  onClick={() => openWith(mode, {})}
                  type="button"
                >
                  {mode === "admin" ? "Open founder dashboard" : "Start a new page"}
                </button>
              )}
              {mode === "login" && !accounts.length && <p>No accounts yet. Sign up first.</p>}
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
              <p className={styles.agree}>No password needed on this computer for now.</p>
            </div>
          ) : (
            <>
              {description && <p className={styles.description}>{description}</p>}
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
                  <span className={styles.password}>
                    <input
                      aria-label={passwordLabel}
                      autoComplete={newPassword ? "new-password" : "current-password"}
                      disabled={mode === "reset" && !resetToken}
                      minLength={newPassword ? 8 : undefined}
                      name="password"
                      placeholder={passwordLabel}
                      required
                      type={passwordVisible ? "text" : "password"}
                    />
                    <button
                      aria-label={passwordVisible ? "Hide password" : "Show password"}
                      onClick={() => setPasswordVisible((visible) => !visible)}
                      type="button"
                    >
                      {passwordVisible ? "Hide" : "Show"}
                    </button>
                  </span>
                )}
                {problem && (
                  <p className={styles.error} role="alert">
                    {problem}
                  </p>
                )}
                <button
                  className={styles.submit}
                  disabled={busy || (mode === "reset" && !resetToken)}
                  type="submit"
                >
                  {busy ? "Please wait…" : button}
                </button>
              </form>
              {mode === "register" && (
                <p className={styles.agree}>
                  By signing up you agree to our <Link href="/terms">Terms</Link> and{" "}
                  <Link href="/privacy">Privacy</Link>.
                </p>
              )}

              {(google || sample) && <p className={styles.or}>or</p>}
              {google && (
                <form action="/auth/google" method="get">
                  <button className={styles.other} type="submit">
                    <Image alt="" height={18} src="/logos/google.svg" width={18} />
                    Continue with Google
                  </button>
                </form>
              )}
              {sample && (
                <button className={styles.other} disabled={busy} onClick={openSample} type="button">
                  Try the sample account
                </button>
              )}
              {mode === "login" && (
                <Link className={styles.forgot} href="/forgot">
                  Forgot password?
                </Link>
              )}
            </>
          )}

          <p className={styles.footer}>
            {preview ? (
              <Link href="/">Back to the website</Link>
            ) : mode === "login" ? (
              <>
                New here? <Link href="/register">Sign up</Link>
              </>
            ) : mode === "register" ? (
              <>
                Have an account? <Link href="/login">Log in</Link>
              </>
            ) : mode === "admin" ? (
              "Only for the Falcoon team"
            ) : (
              <Link href="/login">Back to log in</Link>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
