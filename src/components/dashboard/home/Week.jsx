"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import * as Store from "@/lib/domain/booking";
import { firstName, formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

/** Seven days to tap through, with a dot for each session. */
export function Week() {
  const { view, openPanel } = useDashboard();
  const [picked, setPicked] = useState(null);
  const day = picked ?? view.today;
  const on = (d) => view.sorted.filter((b) => view.day(b.start) === d && b.status !== "cancelled");
  const days = Array.from({ length: 7 }, (_, i) => Store.addDays(view.today, i));
  const list = on(day);
  return (
    <section className="week">
      <div className="weekdays" role="group" aria-label="Day">
        {days.map((d) => {
          const count = on(d).length;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={d === day}
              aria-label={`${view.longDay(d)}, ${plural(count, "session")}`}
              onClick={() => setPicked(d)}
            >
              <span>{formatDay(d, { weekday: "short" })}</span>
              <b className="num">{+d.slice(8)}</b>
              <i>
                {Array.from({ length: Math.min(count, 4) }, (_, i) => (
                  <em key={i} />
                ))}
              </i>
            </button>
          );
        })}
      </div>
      {list.length ? (
        <ul className="stories" aria-label={`Sessions, ${view.dayName(day)}`}>
          {list.map((booking) => {
            const status = view.status(booking);
            const { name } = view.client(booking.clientId);
            const suffix = status === "done" ? ", done" : status === "now" ? ", on now" : "";
            return (
              <li key={booking.id}>
                <button
                  type="button"
                  className={status}
                  aria-label={`${name}, ${booking.service}, ${view.time(booking.start)}${suffix}`}
                  onClick={() => openPanel({ kind: "booking", id: booking.id })}
                >
                  <Avatar name={name} size="xl" />
                  <b>{firstName(name)}</b>
                  <span className="num">
                    {status === "now" ? "On now" : view.time(booking.start)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="free">
          <span className="mute">Nobody booked in.</span>
          <button type="button" className="text" onClick={() => openPanel({ kind: "new", day })}>
            Book someone in
          </button>
        </p>
      )}
    </section>
  );
}
