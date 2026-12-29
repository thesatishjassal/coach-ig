"use client";

import { useAdmin } from "../AdminProvider";

export function FeePaidButton({ id }) {
  const { act, run, tell } = useAdmin();
  return (
    <button
      type="button"
      className="btn"
      onClick={() =>
        run(async () => {
          await act("feePaid", { id });
          tell("Fee marked paid");
        })
      }
    >
      Mark paid
    </button>
  );
}
