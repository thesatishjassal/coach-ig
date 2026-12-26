"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { parseAuthHash, type AuthMode } from "@/lib/auth-form";
import { AuthIllustration } from "./AuthIllustration";
import styles from "./AuthPage.module.css";

interface AuthPageProps {
  mode: AuthMode;
}

interface AuthResponse {
  error?: string;
  go?: string;
  sent?: boolean;
}

interface AuthOptions {
  google: boolean;
  sample: boolean;
}

function subscribeToHashChange(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getHashSnapshot() {
  return window.location.hash;
}

function getServerHashSnapshot() {
  return "";
}

const copy: Record<
  AuthMode,
  { title: string; description: string; storyTitle: string; storyDescription: string }
> = {
  login: {
    title: "Welcome back",
    description: "Sign in to manage your coaching page and bookings.",
    storyTitle: "More time for coaching. Less time sorting bookings.",
    storyDescription:
      "Give clients one clear place to discover your sessions and book a time that works.",
  },
  register: {
    title: "Create your account",
    description: "Start building a simpler home for your coaching business.",
    storyTitle: "Make it easier for clients to say yes.",
    storyDescription:
      "Introduce your sessions, share one link, and let clients book at a time that suits them.",
  },
  forgot: {
    title: "Reset your password",
    description: "We’ll send a private link if there’s an account for that email.",
    storyTitle: "Your coaching page will be here when you’re ready.",
    storyDescription:
      "Get back to your sessions, your clients, and the work you love doing.",
  },
  reset: {
    title: "Choose a new password",
    description: "Choose at least 8 characters that you haven’t used here before.",
    storyTitle: "A fresh start, without losing your work.",
    storyDescription:
      "Your coaching page, session details, and bookings stay safely in your account.",
  },
  admin: {
    title: "Falcoon admin",
    description: "Sign in to manage the Falcoon coaching platform.",
    storyTitle: "Keep the coaching community moving.",
    storyDescription:
      "Review new coaches, keep track of activity, and support the people using Falcoon.",
  },
};

const steps = [
  ["01", "Build your page", "Introduce your approach and sessions."],
  ["02", "Share one link", "Clients choose a session and time."],
  ["03", "Keep it together", "Bookings and calendar in one place."],
];

function isAuthResponse(value: unknown): value is AuthResponse {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return (
    (result.error === undefined || typeof result.error === "string") &&
    (result.go === undefined || typeof result.go === "string") &&
    (result.sent === undefined || typeof result.sent === "boolean")
  );
}

function isAuthOptions(value: unknown): value is AuthOptions {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return typeof result.google === "boolean" && typeof result.sample === "boolean";
}

async function postAuth(
  endpoint: string,
  payload: Record<string, string>,
): Promise<AuthResponse> {
  let response: Response;
  try {
    response = await fetch(`/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Couldn’t reach Falcoon. Check your connection and try again.");
  }

  let body: unknown;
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

export function AuthPage({ mode }: AuthPageProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [savedResetToken, setSavedResetToken] = useState("");
  const hash = useSyncExternalStore(
    subscribeToHashChange,
    getHashSnapshot,
    getServerHashSnapshot,
  );
  const fragment =
    mode === "login" || mode === "reset"
      ? parseAuthHash(mode, hash)
      : { token: "", error: "" };
  const resetToken = fragment.token || savedResetToken;
  const fragmentError =
    mode === "reset" && resetToken ? "" : fragment.error;
  const modeCopy = copy[mode];

  useEffect(() => {
    if (mode !== "login" && mode !== "register") return;
    let active = true;
    fetch("/auth/can", { cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok || !isAuthOptions(body)) {
          throw new Error("Sign-in options are unavailable.");
        }
        if (active) setOptions(body);
      })
      .catch(() => {
        if (active) {
          setNotice(
            "Google sign-in is unavailable right now. You can still use your email and password.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload: Record<string, string> = {};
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
      if (!response.go || !response.go.startsWith("/") || response.go.startsWith("//")) {
        throw new Error("Falcoon couldn’t finish signing you in. Please try again.");
      }
      router.push(response.go);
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

  async function openSample() {
    setError("");
    setBusy(true);
    try {
      const response = await postAuth("sample", {});
      if (!response.go || !response.go.startsWith("/") || response.go.startsWith("//")) {
        throw new Error("Falcoon couldn’t open the sample account. Please try again.");
      }
      router.push(response.go);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "We couldn’t open the sample account. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const needsPassword = mode !== "forgot";
  const passwordLabel =
    mode === "register" || mode === "reset"
      ? "Password (at least 8 characters)"
      : mode === "admin"
        ? "Admin password"
        : "Password";

  return (
    <div className={styles.page}>
      <aside className={styles.story} aria-label="How Falcoon helps coaches">
        <div className={styles.storyInner}>
          <Link className={styles.brand} href="/login">
            Falcoon<span>.</span>
          </Link>
          <div className={styles.storyBody}>
            <div className={styles.storyCopy}>
              <p className={styles.kicker}>Coaching, made easier</p>
              <h2>{modeCopy.storyTitle}</h2>
              <p className={styles.storyDescription}>{modeCopy.storyDescription}</p>
            </div>
            <AuthIllustration className={styles.illustration} />
          </div>
          <ol className={styles.points}>
            {steps.map(([number, title, detail]) => (
              <li className={styles.point} key={number}>
                <span className={styles.pointNumber}>{number}</span>
                <span className={styles.pointText}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.storyFoot}>A calmer way to run your coaching business.</p>
        </div>
      </aside>

      <main className={styles.main}>
        <section className={styles.formCard} aria-labelledby="auth-title">
          <p className={styles.eyebrow}>
            {mode === "admin" ? "Falcoon workspace" : "Your coaching space"}
          </p>
          <h1 id="auth-title">{modeCopy.title}</h1>
          <p className={styles.description}>{modeCopy.description}</p>

          {notice && (
            <p className={styles.notice} role="status">
              {notice}
            </p>
          )}

          {sent ? (
            <>
              <p className={styles.success} role="status">
                If there’s an account for that email, a password-reset link is on its way.
                Check your inbox and spam folder.
              </p>
              <p className={styles.footer}>
                <Link href="/login">Back to log in</Link>
              </p>
            </>
          ) : (
            <>
              {options?.google && (
                <>
                  <form action="/auth/google" className={styles.googleForm} method="get">
                    <button className={styles.googleButton} type="submit">
                      <Image
                        alt=""
                        height={18}
                        src="/assets/start/logo-google.svg"
                        width={18}
                      />
                      {mode === "register" ? "Sign up with Google" : "Continue with Google"}
                    </button>
                  </form>
                  <p className={styles.divider}>or use your email</p>
                </>
              )}

              {(error || fragmentError) && (
                <p className={styles.error} role="alert">
                  {error || fragmentError}
                </p>
              )}

              <form className={styles.form} onSubmit={submit}>
                {mode === "register" && (
                  <label className={styles.field} htmlFor="auth-name">
                    Your name
                    <input
                      autoComplete="name"
                      id="auth-name"
                      maxLength={80}
                      name="name"
                      required
                    />
                  </label>
                )}

                {mode !== "admin" && mode !== "reset" && (
                  <label className={styles.field} htmlFor="auth-email">
                    Email
                    <input
                      autoComplete={mode === "register" ? "email" : "username"}
                      id="auth-email"
                      name="email"
                      placeholder="you@example.com"
                      required
                      type="email"
                    />
                  </label>
                )}

                {needsPassword && (
                  <div className={styles.field}>
                    <label htmlFor="auth-password">{passwordLabel}</label>
                    <span className={styles.passwordField}>
                      <input
                        autoComplete={
                          mode === "register" || mode === "reset"
                            ? "new-password"
                            : "current-password"
                        }
                        disabled={mode === "reset" && !resetToken}
                        id="auth-password"
                        minLength={mode === "register" || mode === "reset" ? 8 : undefined}
                        name="password"
                        required
                        type={passwordVisible ? "text" : "password"}
                      />
                      <button
                        aria-label={passwordVisible ? "Hide password" : "Show password"}
                        aria-pressed={passwordVisible}
                        className={styles.passwordToggle}
                        onClick={() => setPasswordVisible((visible) => !visible)}
                        type="button"
                      >
                        {passwordVisible ? "Hide" : "Show"}
                      </button>
                    </span>
                  </div>
                )}

                {mode === "login" && (
                  <div className={styles.formMeta}>
                    <Link href="/forgot">Forgot your password?</Link>
                  </div>
                )}

                <button
                  className={styles.submit}
                  disabled={busy || (mode === "reset" && !resetToken)}
                  type="submit"
                >
                  {busy
                    ? "Please wait…"
                    : mode === "register"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Email me a reset link"
                        : mode === "reset"
                          ? "Save new password"
                          : "Log in"}
                </button>
              </form>

              {options?.sample && (
                <button
                  className={styles.sampleButton}
                  disabled={busy}
                  onClick={openSample}
                  type="button"
                >
                  Explore the sample coach account
                </button>
              )}

              <p className={styles.footer}>
                {mode === "login" && (
                  <>
                    New to Falcoon? <Link href="/register">Create an account</Link>
                  </>
                )}
                {mode === "register" && (
                  <>
                    Already have an account? <Link href="/login">Log in</Link>
                  </>
                )}
                {(mode === "forgot" || mode === "reset") && (
                  <Link href="/login">Back to log in</Link>
                )}
                {mode === "admin" && (
                  <>
                    Are you a coach? <Link href="/login">Log in here</Link>
                  </>
                )}
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
