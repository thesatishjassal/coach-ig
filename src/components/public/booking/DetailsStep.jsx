"use client";

import { SHOWCASE } from "@/lib/showcase";
import { usePublicPage } from "../PublicPageProvider";

export function DetailsStep({ details, button, busy, onChange, onSubmit, onBack }) {
  const { view } = usePublicPage();
  const field = (name) => ({
    name,
    maxLength: 100,
    value: details[name],
    onChange: (event) => onChange({ ...details, [name]: event.target.value }),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="fl">
        <span>Full name</span>
        <input {...field("name")} autoComplete="name" required autoFocus />
      </label>
      <label className="fl">
        <span>Email</span>
        <input {...field("email")} type="email" autoComplete="email" required />
      </label>
      <label className="fl">
        <span>Mobile (optional)</span>
        <input {...field("phone")} type="tel" autoComplete="tel" />
      </label>
      {view.wa && (
        <label className="yes2">
          <input
            type="checkbox"
            checked={details.wa}
            onChange={(event) => onChange({ ...details, wa: event.target.checked })}
          />
          <span>Send my booking and reminders on WhatsApp too</span>
        </label>
      )}
      {SHOWCASE && (
        <p className="sm">
          This is a sample page that anyone can open, so please use a made-up name and email. No
          real booking is made.
        </p>
      )}
      <div className="sumy">
        <button className="btn" disabled={busy}>
          {button}
        </button>
      </div>
      <button type="button" className="lnk" onClick={onBack}>
        Pick another time
      </button>
    </form>
  );
}
