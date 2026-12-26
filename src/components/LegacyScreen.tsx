"use client";

import { useEffect } from "react";
import { legacyScriptsFor, type LegacyScreen as Screen } from "@/lib/legacy-scripts";

interface LegacyScreenProps {
  screen: Screen;
  baseHref?: string;
}

const styles: Record<Screen, string[]> = {
  dashboard: ["/assets/coach/app.css"],
  admin: ["/assets/coach/app.css"],
  account: ["/assets/start/start.css"],
  public: ["/assets/coach/page.css", "/assets/start/top.css"],
};

function installTheme() {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = "auto";
  try {
    preference = window.localStorage.getItem("falcoon-theme") || "auto";
  } catch (error) {
    console.warn("Falcoon could not read the saved theme preference.", error);
  }

  const paint = () => {
    document.documentElement.dataset.theme =
      preference === "auto" ? (media.matches ? "dark" : "light") : preference;
  };
  window.Theme = {
    get: () => preference,
    set: (value) => {
      preference = value;
      try {
        window.localStorage.setItem("falcoon-theme", value);
      } catch (error) {
        console.warn("Falcoon could not save the theme preference.", error);
      }
      paint();
    },
  };
  media.addEventListener("change", paint);
  paint();
  return () => {
    media.removeEventListener("change", paint);
  };
}

async function setPublicPageConfig() {
  window.PAGE_PATHS = true;
  const response = await fetch(new URL("api/page", document.baseURI), {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Public page setup failed (${response.status}).`);
  }

  const data = await response.json();
  const page = data.page || {};
  const photo =
    typeof page.photo === "string" && page.photo.startsWith("data:")
      ? new URL("page/photo", document.baseURI).href
      : page.photo || "";
  window.FALCOON = {
    stripeAccount: data.stripeAccount,
    paypalMerchant: data.paypalMerchant,
    ...(!data.closed && {
      top: {
        name: data.name,
        role: page.role || "",
        about: page.about || "",
        photo,
        brand: page.brand || "#012169",
        experience: page.experience || "",
        place: page.place || "",
        mine: !!data.mine,
      },
    }),
  };
}

function appendScript(src: string): Promise<HTMLScriptElement> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve(script);
    script.onerror = () =>
      reject(new Error(`Falcoon could not load screen script: ${src}`));
    document.body.appendChild(script);
  });
}

export function LegacyScreen({ screen, baseHref = "/" }: LegacyScreenProps) {
  useEffect(() => {
    const removeThemeListener = screen === "public" ? () => {} : installTheme();
    const base = document.createElement("base");
    base.href = baseHref;
    document.head.prepend(base);
    const stylesheetLinks = styles[screen].map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
      return link;
    });
    const loadedScripts: HTMLScriptElement[] = [];
    let cancelled = false;
    const error = document.querySelector<HTMLElement>("[data-screen-error]");

    const start = async () => {
      try {
        if (screen === "public") {
          try {
            await setPublicPageConfig();
          } catch (reason) {
            console.error("Falcoon public-page setup failed.", reason);
          }
        }
        for (const src of legacyScriptsFor(screen)) {
          if (cancelled) return;
          loadedScripts.push(await appendScript(src));
        }
      } catch (reason) {
        console.error("Falcoon screen initialization failed.", reason);
        if (error) {
          error.textContent = "This page could not be loaded. Please refresh and try again.";
          error.hidden = false;
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
      removeThemeListener();
      base.remove();
      stylesheetLinks.forEach((link) => link.remove());
      loadedScripts.forEach((script) => script.remove());
    };
  }, [baseHref, screen]);

  if (screen === "account") {
    return (
      <>
        <header className="top" id="top" />
        <main className="mid" id="mid" tabIndex={-1}>
          <p className="soft">Loading…</p>
        </main>
        <p className="said" id="said" role="status" aria-live="polite" />
        <p role="alert" data-screen-error hidden />
      </>
    );
  }

  if (screen === "public") {
    return (
      <>
        <main id="page" />
        <p role="alert" data-screen-error hidden />
      </>
    );
  }

  return (
    <>
      <div className="shell">
        <nav className="side" data-side aria-label="Main" />
        <header className="topbar" data-bar />
        <main
          id="main"
          className={screen === "admin" ? "adm" : undefined}
          tabIndex={-1}
        >
          <p className="empty">Loading…</p>
        </main>
      </div>
      <dialog className="panel" data-panel aria-labelledby="panel-t">
        <div className="panel-in" data-panel-in />
      </dialog>
      <div className="corner" data-corner role="status" aria-live="polite" />
      <p role="alert" data-screen-error hidden />
    </>
  );
}
