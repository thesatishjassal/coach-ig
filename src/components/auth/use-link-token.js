"use client";

import { useState, useSyncExternalStore } from "react";
import { parseAuthHash } from "@/lib/auth-form";

function onHashChange(tell) {
  window.addEventListener("hashchange", tell);
  return () => window.removeEventListener("hashchange", tell);
}

/** The secret in a link we emailed. It sits after the #, so it never reaches a server's records. */
export function useLinkToken(mode) {
  const [kept, setKept] = useState("");
  const hash = useSyncExternalStore(
    onHashChange,
    () => window.location.hash,
    () => "",
  );
  const found =
    mode === "login" || mode === "reset" ? parseAuthHash(mode, hash) : { token: "", error: "" };
  const token = found.token || kept;

  /** Takes it out of the address bar once it's been used. */
  function use() {
    setKept(token);
    if (window.location.hash)
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    return token;
  }
  return { token, use, problem: mode === "reset" && token ? "" : found.error };
}
