"use client";

import { useSend } from "@/api";
import { useAccount } from "../AccountProvider";

export function Input({ label, ...input }) {
  return (
    <label className="f">
      <span>{label}</span>
      <input {...input} />
    </label>
  );
}

export function BackButton({ onBack }) {
  return (
    <button type="button" className="link" onClick={onBack}>
      Back
    </button>
  );
}

/** Saves one step's answers, then moves on. */
export function StepForm({ action, onNext, onBack, children, ...form }) {
  const { send, busy, error } = useSend(useAccount().save);
  async function submit(event) {
    event.preventDefault();
    const answers = Object.fromEntries(new FormData(event.currentTarget));
    if (await send({ ...answers, do: action })) onNext();
  }
  return (
    <form {...form} onSubmit={submit} noValidate>
      {children}
      <p className="err" role="alert">
        {error}
      </p>
      <div className="next">
        <button className="btn" disabled={busy}>
          Next
        </button>
        {onBack && <BackButton onBack={onBack} />}
      </div>
    </form>
  );
}
