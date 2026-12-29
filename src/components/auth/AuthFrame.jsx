import Image from "next/image";
import Link from "next/link";
import { FalcoonLogo } from "@/components/ui/FalcoonLogo";
import styles from "./AuthPage.module.css";

const TITLES = {
  login: "Log in",
  register: "Create your account",
  forgot: "Forgot password?",
  reset: "Choose a new password",
  admin: "Founder log in",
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

function Footer({ mode, preview }) {
  if (preview) return <Link href="/">Back to the website</Link>;
  if (mode === "admin") return "Only for the Falcoon team";
  if (mode === "login")
    return (
      <>
        New here? <Link href="/register">Sign up</Link>
      </>
    );
  if (mode === "register")
    return (
      <>
        Have an account? <Link href="/login">Log in</Link>
      </>
    );
  return <Link href="/login">Back to log in</Link>;
}

/** What every one of these pages shares: the photo, the name, the title and the line at the bottom. */
export function AuthFrame({ mode, preview, children }) {
  const photo = mode === "register" ? PHOTOS.call : PHOTOS.desk;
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
            <FalcoonLogo height={56} />
          </Link>
          <h1>{preview ? "Look around Falcoon" : TITLES[mode]}</h1>
          {children}
          <p className={styles.footer}>
            <Footer mode={mode} preview={preview} />
          </p>
        </div>
      </main>
    </div>
  );
}
