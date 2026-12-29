"use client";

import { useState } from "react";

export function SaveForm({
  onSave,
  submit = "Save",
  sticky = true,
  submitClass = "btn main",
  extra,
  children,
  ...form
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSave(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {extra ? (
        <div className="row">
          <button className={submitClass} disabled={busy}>
            {submit}
          </button>
          {extra}
        </div>
      ) : (
        <button className={submitClass} disabled={busy}>
          {submit}
        </button>
      )}
    </>
  );
  return (
    <form {...form} onSubmit={save}>
      {children}
      {sticky ? <div className="savebar">{footer}</div> : footer}
    </form>
  );
}
