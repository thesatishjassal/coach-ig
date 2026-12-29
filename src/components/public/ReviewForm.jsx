"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { callApi } from "@/lib/api";

/** A client leaving a review, from the link the coach sent. */
export function ReviewForm({ slug, coach, reviewKey }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const review = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await callApi(`/${slug}/api/review`, { ...review, key: reviewKey });
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <main className="one" role="status">
        <h1>Thank you</h1>
        <p>Your review has been sent.</p>
      </main>
    );
  }
  return (
    <main className="one">
      <h1>How was your session with {coach}?</h1>
      <p className="mute">
        Your stars, name, words and video show on {coach.split(" ")[0]}’s page.
      </p>
      <form onSubmit={submit}>
        <fieldset>
          <legend className="vh">Stars</legend>
          {/* highest first: the styles light up every star before the chosen one */}
          <div className="pick5">
            {[5, 4, 3, 2, 1].map((stars) => (
              <label key={stars}>
                <Icon name="star" />
                <input
                  type="radio"
                  name="stars"
                  value={stars}
                  required
                  aria-label={stars === 1 ? "1 star" : `${stars} stars`}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <label className="fl">
          <span>A few words</span>
          <textarea name="words" rows={4} maxLength={400} />
        </label>
        <label className="fl">
          <span>Or a video link (optional)</span>
          <input name="video" type="url" maxLength={300} placeholder="https://" />
        </label>
        <label className="fl">
          <span>Your first name</span>
          <input name="name" required maxLength={40} autoComplete="given-name" />
        </label>
        {error && (
          <p className="er" role="alert">
            {error}
          </p>
        )}
        <button className="btn full" disabled={busy}>
          Send review
        </button>
      </form>
    </main>
  );
}
