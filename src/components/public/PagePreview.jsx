"use client";

import { useEffect, useRef, useState } from "react";
import { PublicPage } from "./PublicPage";

/** The public page inside the coach's dashboard, showing changes that aren't saved yet. */
export function PagePreview({ slug, initial }) {
  const [view, setView] = useState(initial);
  const [session, setSession] = useState("");
  const [look, setLook] = useState(null);
  const lastFocus = useRef("");

  useEffect(() => {
    const ready = () => window.parent.postMessage({ falcoon: "ready" }, window.location.origin);
    function onMessage(event) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.falcoon === "hello") return ready();
      if (event.data?.falcoon !== "draft") return;
      const { view: next, focus } = event.data;
      setView({ ...next, mine: true });
      if (!focus) return;
      setSession(focus.id ?? "");
      /* scroll when a different form opens, not at every letter */
      const id = JSON.stringify(focus);
      if (id !== lastFocus.current) setLook({ key: focus.key });
      lastFocus.current = id;
    }
    window.addEventListener("message", onMessage);
    ready();
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!look) return;
    const part = look.key ? document.getElementById(look.key) : null;
    window.scrollTo({ top: part ? part.offsetTop - 70 : 0, behavior: "instant" });
  }, [look]);

  return (
    <PublicPage
      slug={slug}
      view={view}
      session={session}
      goTo={(id) => {
        setSession(id);
        setLook({});
      }}
    />
  );
}
