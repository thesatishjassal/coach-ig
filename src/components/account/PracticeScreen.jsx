"use client";

import { useState } from "react";
import { callApi } from "@/lib/api";
import { errorText } from "./AccountProvider";

/** Stands in for a brand's sign-in page in the demo, where nothing is really connected. */
export function PracticeScreen({ slug, name, title, tap }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function finish() {
    setBusy(true);
    try {
      const { go } = await callApi(`/${slug}/api/practice`, { name });
      window.location.assign(go);
    } catch (reason) {
      setError(errorText(reason));
      setBusy(false);
    }
  }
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
        <button type="button" className="btn wide" disabled={busy} onClick={finish}>
          Finish practice
        </button>
        <a className="btn quiet wide" href={`/${slug}/connect?from=${name}`}>
          Cancel
        </a>
      </div>
    </main>
  );
}
