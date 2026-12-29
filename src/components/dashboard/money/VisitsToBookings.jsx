"use client";

import { Meter } from "./Meter";

function percent(part, whole) {
  if (!whole) return "–";
  const share = (part / whole) * 100;
  return `${share < 10 ? Math.round(share * 10) / 10 : Math.round(share)}%`;
}

function advice({ visits, started, booked }) {
  if (visits <= 50) return "Share your page to see how visitors turn into bookings.";
  if (started < visits * 0.06) {
    return "Most visitors leave before they pick a time. Try a stronger first line, or a short intro video.";
  }
  if (booked < started * 0.5) {
    return "More than half the people who pick a time don’t finish. Check your price and how you take payment.";
  }
  return "Once people pick a time, most of them book. More visitors should mean more bookings.";
}

/** How many visitors picked a time, how many of them booked, and what to do about it. */
export function VisitsToBookings({ report }) {
  const { visits, started, booked } = report;
  const share = (part) => (visits ? part / visits : 0);
  return (
    <section className="block">
      <h2>From visit to booking</h2>
      <ul className="fun">
        <Meter label="Opened your page" value={visits} share={share(visits)} note="visits" />
        <Meter
          label="Picked a time"
          value={started}
          share={share(started)}
          note={`${percent(started, visits)} of visits`}
        />
        <Meter
          label="Booked"
          value={booked}
          share={share(booked)}
          note={`${percent(booked, visits)} of visits`}
        />
      </ul>
      <p className="tipline">{advice(report)}</p>
    </section>
  );
}
