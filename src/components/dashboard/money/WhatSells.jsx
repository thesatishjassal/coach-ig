"use client";

import { plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { Meter } from "./Meter";

/** Each session's takings, against the one that earned the most. */
export function WhatSells({ kinds }) {
  const { money } = useDashboard().view;
  const best = Math.max(1, ...kinds.map((kind) => kind.money));
  return (
    <section className="block">
      <h2>What sells</h2>
      {kinds.length ? (
        <ul className="fun">
          {kinds.map((kind) => (
            <Meter
              key={kind.name}
              label={kind.name}
              value={money(kind.money)}
              share={kind.money / best}
              note={plural(kind.n, "session")}
            />
          ))}
        </ul>
      ) : (
        <p className="empty">Nothing sold in this period yet.</p>
      )}
    </section>
  );
}
