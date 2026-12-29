"use client";

import { useState } from "react";
import { useDashboard } from "../DashboardProvider";

/** One web address with its own save button. */
export function UrlForm({ label, placeholder = "https://", button, value, said, onSave }) {
  const { tell } = useDashboard();
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get("url"));
    setBusy(true);
    try {
      await onSave(url);
      tell(said);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label className="f">
        <span>{label}</span>
        <span className="inline">
          <input name="url" type="url" placeholder={placeholder} defaultValue={value} />
          <button className="btn" disabled={busy}>
            {button}
          </button>
        </span>
      </label>
    </form>
  );
}
