"use client";

import { useAdmin } from "../AdminProvider";

export function DeclineButton({ id }) {
  const { openPanel } = useAdmin();
  return (
    <button type="button" className="btn" onClick={() => openPanel({ kind: "decline", id })}>
      Decline
    </button>
  );
}
