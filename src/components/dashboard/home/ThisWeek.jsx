"use client";

import * as Auto from "@/lib/domain/automation";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";

export function ThisWeek() {
  const { state, view } = useDashboard();
  const from = view.midnight(Store.addDays(view.today, -6));
  const week = Auto.report(state, from, view.now + 1);
  const people = state.clients.filter((c) => c.since && Date.parse(c.since) >= from).length;
  return (
    <section className="block">
      <h2>Last 7 days</h2>
      <ul className="three">
        <li>
          <b className="num">{week.sessions}</b>sessions
        </li>
        <li>
          <b className="num">{people}</b>new clients
        </li>
        <li>
          <b className="num">{week.visits}</b>page visits
        </li>
      </ul>
    </section>
  );
}
