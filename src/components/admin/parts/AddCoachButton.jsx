"use client";

import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";

export function AddCoachButton() {
  const { openPanel } = useAdmin();
  return (
    <button type="button" className="btn main" onClick={() => openPanel({ kind: "form" })}>
      <Icon name="plus" />
      Add a coach
    </button>
  );
}
