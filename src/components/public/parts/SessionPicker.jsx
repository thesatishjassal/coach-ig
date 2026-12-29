"use client";

import { useState } from "react";
import { filtersFor, hasTag } from "@/lib/domain/session-tags";
import { SessionCards } from "./SessionCards";

/** All the sessions, with buttons to narrow them down when they differ. */
export function SessionPicker({ list }) {
  const [on, setOn] = useState([]);
  const filters = filtersFor(list);
  const chosen = on.filter((word) => filters.includes(word));
  const shown = list.filter((service) => chosen.every((word) => hasTag(service, word)));
  const toggle = (word) =>
    setOn(chosen.includes(word) ? chosen.filter((w) => w !== word) : [...chosen, word]);
  return (
    <>
      {filters.length > 0 && (
        <div className="filt" role="group" aria-label="Filter sessions">
          {filters.map((word) => (
            <button
              key={word}
              type="button"
              aria-pressed={chosen.includes(word)}
              onClick={() => toggle(word)}
            >
              {word}
            </button>
          ))}
        </div>
      )}
      {shown.length ? (
        <SessionCards list={shown} />
      ) : (
        <p>
          No session has all of those.{" "}
          <button type="button" className="lnk" onClick={() => setOn([])}>
            Show them all
          </button>
        </p>
      )}
    </>
  );
}
