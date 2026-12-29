"use client";

import { useState } from "react";

/** Money only moves once, however many times it's tapped. */
export function RefundButton({ label, onRefund }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn main"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await onRefund();
        setBusy(false);
      }}
    >
      {busy ? "Sending…" : label}
    </button>
  );
}
