"use client";

import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton } from "../parts/ExternalButton";
import { MessageButton } from "../parts/MessageButton";

export function NextSession() {
  const { view, openPanel } = useDashboard();
  const next = view.sorted.find((b) => b.status === "booked" && Store.end(b) > view.now);
  if (!next) return null;
  const client = view.client(next.clientId);
  const isToday = view.day(next.start) === view.today;
  const owes = next.payment === "unpaid" && next.price > 0;
  const heading =
    Store.start(next) <= view.now
      ? `On now, ${view.span(Store.end(next) - view.now)} left`
      : isToday
        ? `Next, in ${view.span(Store.start(next) - view.now)}`
        : `Next, ${view.midText(next.start)}`;
  return (
    <section className="next">
      <p className="t">{heading}</p>
      <h2>
        <button
          type="button"
          className="link"
          onClick={() => openPanel({ kind: "booking", id: next.id })}
        >
          {client.name}
        </button>
      </h2>
      <p>
        {next.service},{" "}
        {isToday
          ? `${view.time(next.start)} to ${view.time(Store.end(next))}`
          : `${next.minutes} min`}
        {owes && ", not paid yet"}
      </p>
      {client.note && (
        <p className="prep">
          <b>Your note</b> {client.note}
        </p>
      )}
      <div className="row">
        <ExternalButton href={view.joinLink(next)} className="main">
          Join
        </ExternalButton>
        <MessageButton client={client} kind={owes ? "unpaid" : "hello"} booking={next} />
      </div>
    </section>
  );
}
