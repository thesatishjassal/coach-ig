"use client";

import { useDashboard } from "../DashboardProvider";

function Fact({ value, label }) {
  return (
    <li>
      <b className="num">{value}</b>
      <span className="mute">{label}</span>
    </li>
  );
}

/** Five short facts about the clients who paid in this period. */
export function ClientFacts({ report }) {
  const { money } = useDashboard().view;
  const { clients, again, each, hours, missed } = report;
  return (
    <section className="block wide">
      <h2>Your clients</h2>
      <ul className="facts3">
        <Fact value={clients} label={clients === 1 ? "paying client" : "paying clients"} />
        <Fact value={clients ? `${Math.round((again / clients) * 100)}%` : "–"} label="came back" />
        <Fact value={clients ? money(Math.round(each)) : "–"} label="from each client" />
        <Fact value={Math.round(hours * 10) / 10} label="hours coached" />
        <Fact value={missed} label={missed === 1 ? "no-show" : "no-shows"} />
      </ul>
    </section>
  );
}
