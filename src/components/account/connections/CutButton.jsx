"use client";

import { useEffect, useState } from "react";

/** Asks once more before turning something off, then forgets after a moment. */
export function CutButton({ text, title, onCut }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(timer);
  }, [sure]);
  return (
    <button
      type="button"
      className="link"
      aria-label={sure ? undefined : `${text} ${title}`}
      disabled={busy}
      onClick={async () => {
        if (!sure) return setSure(true);
        setBusy(true);
        await onCut();
        setBusy(false);
        setSure(false);
      }}
    >
      {sure ? "Tap again to confirm" : text}
    </button>
  );
}
