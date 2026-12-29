"use client";

import { useAdmin } from "../AdminProvider";

export function ApproveButton({ id, quiet, children = "Approve" }) {
  const { act, run, openPanel } = useAdmin();
  return (
    <button
      type="button"
      className={quiet ? "btn" : "btn main"}
      onClick={() =>
        run(async () => {
          await act("approve", { id });
          openPanel({ kind: "told", id, what: "approve" });
        })
      }
    >
      {children}
    </button>
  );
}
