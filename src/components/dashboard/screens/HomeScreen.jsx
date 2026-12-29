"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { addMonths } from "@/lib/periods";
import { firstName, formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton, MessageButton, PageHead } from "../parts";

function TodayStories() {
  const { view, openPanel } = useDashboard();
  const list = view.sorted.filter(
    (b) => view.day(b.start) === view.today && b.status !== "cancelled",
  );
  if (!list.length) return <p className="empty">No sessions today. Enjoy the quiet.</p>;
  return (
    <ul className="stories" aria-label="Today’s sessions">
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
              <span className="num">{status === "now" ? "On now" : view.time(booking.start)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function NextSession() {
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
      <div className="row">
        <ExternalButton href={view.joinLink(next)} className="main">
          Join
        </ExternalButton>
        <MessageButton client={client} kind={owes ? "unpaid" : "hello"} booking={next} />
      </div>
    </section>
  );
}

function MonthSoFar() {
  const { slug, view } = useDashboard();
  const { now, today } = view;
  const start = view.midnight(addMonths(today, 0));
  const before = view.midnight(addMonths(today, -1));
  const month = view.sum(view.paidBetween(start, now + 1));
  const diff = month - view.sum(view.paidBetween(before, Math.min(start, before + (now - start))));
  return (
    <Link className="cash" href={`/${slug}/business`}>
      <span>
        <b>{formatDay(today, { month: "long" })} so far</b>
        <span className="mute">
          {diff === 0
            ? "Same as this point last month"
            : `${view.money(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than this point last month`}
        </span>
      </span>
      <span className="big num">{view.money(month)}</span>
      <Icon name="right" />
    </Link>
  );
}

function ToSortOut() {
  const { slug, view, openPanel } = useDashboard();
  const list = [...view.toRefund, ...view.toPay];
  if (!list.length) {
    const week = view.sorted.filter(
      (b) =>
        b.status === "booked" &&
        Store.start(b) > view.now &&
        Store.start(b) < view.now + 7 * Store.DAY,
    ).length;
    return (
      <p className="empty">
        All paid and up to date. {plural(week, "session")} in the next 7 days.
      </p>
    );
  }
  return (
    <section>
      <h2 className="sub">To sort out</h2>
      <ul className="feed">
        {list.slice(0, 5).map((booking) => {
          const client = view.client(booking.clientId);
          const refund = booking.payment === "paid";
          return (
            <li key={booking.id}>
              <button
                type="button"
                className="tap"
                onClick={() => openPanel({ kind: "booking", id: booking.id })}
              >
                <Avatar name={client.name} />
                <span>
                  <b>
                    {refund
                      ? `Refund ${view.money(booking.price)} to ${client.name}`
                      : `${client.name} owes ${view.money(booking.price)}`}
                  </b>
                  <span className="mute">
                    {refund
                      ? `Cancelled ${booking.service.toLowerCase()}, ${view.dayName(view.day(booking.start))}`
                      : `${booking.service}, ${view.midText(booking.start)}`}
                  </span>
                </span>
              </button>
              {refund ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => openPanel({ kind: "booking", id: booking.id, after: "refund" })}
                >
                  Refund
                </button>
              ) : (
                <MessageButton
                  client={client}
                  kind="unpaid"
                  booking={booking}
                  label={() => "Ask"}
                  fallback={
                    <button
                      type="button"
                      className="btn"
                      onClick={() => openPanel({ kind: "booking", id: booking.id })}
                    >
                      View
                    </button>
                  }
                />
              )}
            </li>
          );
        })}
      </ul>
      {list.length > 5 && (
        <Link className="text" href={`/${slug}/business?show=due`}>
          See all {list.length}
        </Link>
      )}
    </section>
  );
}

export function HomeScreen() {
  const { view } = useDashboard();
  return (
    <div className="home">
      <PageHead title={view.longDay(view.today)} />
      <TodayStories />
      <NextSession />
      <MonthSoFar />
      <ToSortOut />
    </div>
  );
}
