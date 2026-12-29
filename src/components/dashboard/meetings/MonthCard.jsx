"use client";

import Link from "next/link";
import { DAYS } from "@/lib/domain/booking";
import { formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

/** This month at a glance: days with bookings, and days nobody can book. */
export function MonthCard() {
  const { slug, state, view } = useDashboard();
  const { hours } = state;
  const month = view.today.slice(0, 8);
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const before = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const booked = {};
  for (const booking of view.sorted) {
    if (booking.status === "cancelled") continue;
    const day = view.day(booking.start);
    booked[day] = (booked[day] ?? 0) + 1;
  }
  const isOff = (day, index) =>
    !hours.week[DAYS[index % 7]].length ||
    hours.timeOff.some((away) => day >= away.from && day <= away.to);

  return (
    <Link className="monthcard" href={`/${slug}/calendar`}>
      <b>{formatDay(view.today, { month: "long" })}</b>
      <span className="cells">
        {Array.from({ length: before }, (_, i) => (
          <i key={`gap${i}`} className="gap" />
        ))}
        {Array.from({ length }, (_, i) => {
          const day = month + String(i + 1).padStart(2, "0");
          const count = booked[day];
          const off = !count && isOff(day, before + i);
          return (
            <i
              key={day}
              className={`${count ? "has" : off ? "off" : ""} ${day === view.today ? "now" : ""}`}
              title={count ? plural(count, "session") : off ? "Closed" : undefined}
            >
              {i + 1}
            </i>
          );
        })}
      </span>
      <span className="key">
        <i className="has" /> Booked
        <i className="off" /> Closed
      </span>
    </Link>
  );
}
