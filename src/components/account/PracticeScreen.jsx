"use client";

import { api, useSend } from "@/api";
import { goTo } from "@/lib/browser";

/** Stands in for a brand's sign-in page in the demo, where nothing is really connected. */
export function PracticeScreen({ slug, name, title, tap }) {
  const { send, busy, error } = useSend(async () =>
    goTo((await api.account.practice(slug, name)).go),
  );
  return (
    <main className="door">
      <div className="box">
        <h1>Practice: {title}</h1>
        <p className="lead">
          {tap
            ? "Online, this turns on in one tap. Nothing is really connected here."
            : `Online, ${title}’s own sign-in page opens here. The coach logs in, agrees, and comes straight back. Nothing is really connected in this copy.`}
        </p>
        <p className="err" role="alert">
          {error}
        </p>
        <button type="button" className="btn wide" disabled={busy} onClick={() => send()}>
          Finish practice
        </button>
        <a className="btn quiet wide" href={`/${slug}/connect?from=${name}`}>
          Cancel
        </a>
      </div>
    </main>
  );
}
