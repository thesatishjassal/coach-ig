"use client";

import { formatDay } from "@/lib/text";
import { daysOf, longDay } from "../days";
import { usePublicPage } from "../PublicPageProvider";

/** The next free times, one tap from booking. */
export function QuickTimes({ service, day, onDay }) {
  const { view, open, book } = usePublicPage();
  const free = daysOf(view, service);
  const days = Object.keys(free).sort().slice(0, 4);
  if (!open || !days.length) {
    return <p className="mute">{open ? "No free times right now." : "Bookings are paused."}</p>;
  }
  const chosen = days.includes(day) ? day : days[0];
  const all = free[chosen];
  /* up to six, spread over the day */
  const times =
    all.length <= 6
      ? all
      : [0, 1, 2, 3, 4, 5].map((i) => all[Math.round((i * (all.length - 1)) / 5)]);
  return (
    <div>
      <div className="qd n">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === chosen}
            aria-label={longDay(d)}
            onClick={() => onDay(d)}
          >
            {formatDay(d, { weekday: "short" })}
            <b>{+d.slice(8)}</b>
          </button>
        ))}
      </div>
      <div className="tm n">
        {times.map((time) => (
          <button
            key={time}
            type="button"
            onClick={() => book({ serviceId: service.id, day: chosen, time })}
          >
            {time}
          </button>
        ))}
      </div>
      <button type="button" className="lnk" onClick={() => book({ serviceId: service.id })}>
        See all dates and times
      </button>
    </div>
  );
}
