"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { copyText } from "@/lib/api";
import * as Auto from "@/lib/domain/automation";
import * as Store from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";
import { addMonths } from "@/lib/periods";
import { firstName, formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton, MessageButton } from "../parts";
import { pickToday, todayList } from "../today-list";
import { placeOf } from "./MeetingsScreen";

function Hello() {
  const { state, view } = useDashboard();
  const hour = +view.time(view.now).slice(0, 2);
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const left = view.sorted.filter(
    (b) => b.status === "booked" && view.day(b.start) === view.today && Store.end(b) > view.now,
  );
  return (
    <header className="hello">
      <p className="mute">{view.longDay(view.today)}</p>
      <h1>
        Good {part}, {firstName(state.account.name)}
      </h1>
      <p>
        {left.length
          ? `${plural(left.length, "session")} to go today.`
          : view.sorted.length
            ? "No more sessions today. Enjoy the quiet."
            : "Let’s get your first booking."}
      </p>
    </header>
  );
}

/** Seven days to tap through, with a dot for each session. */
function Week() {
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

/** Keeps today's five on this device, with any ticked off by hand. Starts again each day. */
function useToday(slug, day, keys) {
  const name = `falcoon-today-${slug}`;
  const [memory, setMemory] = useState(null);
  const now = keys.join("|");
  useEffect(() => {
    const timer = setTimeout(() => {
      let old = null;
      try {
        old = JSON.parse(localStorage.getItem(name) ?? "null");
      } catch {
        /* private browsing: the list still works, it just starts again on a reload */
      }
      setMemory((held) => {
        const kept = [held, old].find((x) => x?.day === day) ?? { picked: [], ticked: [] };
        return { ...kept, day, picked: pickToday(kept.picked, now ? now.split("|") : []) };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [name, day, now]);
  useEffect(() => {
    if (!memory) return;
    try {
      localStorage.setItem(name, JSON.stringify(memory));
    } catch {
      /* the same */
    }
  }, [name, memory]);
  return {
    picked: memory?.picked ?? pickToday([], keys),
    ticked: memory?.ticked ?? [],
    tick: (key) => setMemory((held) => held && { ...held, ticked: [...held.ticked, key] }),
  };
}

function TodayList() {
  const { slug, state, view, act, run, tell, openPanel } = useDashboard();
  const router = useRouter();
  const [all, setAll] = useState(false);
  const every = todayList(state, view, placeOf(state));
  const today = useToday(
    slug,
    view.today,
    every.map((item) => item.key),
  );
  const waiting = every.filter((item) => !today.ticked.includes(item.key));
  const list = waiting.filter((item) => today.picked.includes(item.key));
  const total = today.picked.length;
  const done = total - list.length;
  const later = waiting.length - list.length;

  const go = {
    photo: () => openPanel({ kind: "part", key: "top" }),
    place: () => router.push(`/${slug}/meetings`),
    pay: () => router.push(`/${slug}/payments`),
    share: () => {
      void copyText(view.absolute(view.pagePath()), tell);
      today.tick("share");
    },
  };
  const show = (booking, after) => openPanel({ kind: "booking", id: booking.id, after });
  const askReview = (booking) =>
    run(async () => {
      await act("reviewLink", { id: booking.id });
      show(booking, "review");
    });

  const button = (label, onClick) => (
    <button type="button" className="btn" onClick={onClick}>
      {label}
    </button>
  );
  function action({ key, kind, booking }) {
    if (kind === "refund") return button("Refund", () => show(booking, "refund"));
    if (kind === "review") return button("Ask", () => askReview(booking));
    if (kind === "owes")
      return (
        <MessageButton
          client={view.client(booking.clientId)}
          kind="unpaid"
          booking={booking}
          label={() => "Remind"}
          fallback={button("View", () => show(booking))}
        />
      );
    return button(key === "share" ? "Copy link" : "Do it", go[key]);
  }

  return (
    <section className="block todolist">
      <div className="chead">
        <h2>To do today</h2>
        {total > 0 && (
          <span className="mute num">
            {done} of {total} done
          </span>
        )}
      </div>
      {total > 0 && (
        <div
          className="track"
          role="progressbar"
          aria-label="Done today"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <i style={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
      {!list.length && (
        <div className="alldone">
          <span>
            <Icon name="tick" />
          </span>
          <b>All done for today</b>
          <p className="mute">
            {later
              ? "The rest can wait until tomorrow."
              : "Nobody owes you money. Nothing is waiting."}
          </p>
        </div>
      )}
      {(all ? waiting : list).length > 0 && (
        <ul className="feed">
          {(all ? waiting : list).map((item) => (
            <li key={item.key}>
              <button
                type="button"
                className="tap"
                onClick={() => (item.booking ? show(item.booking) : go[item.key]())}
              >
                {item.booking ? (
                  <Avatar name={view.client(item.booking.clientId).name} />
                ) : (
                  <span className="ico">
                    <Icon name={item.icon} />
                  </span>
                )}
                <span>
                  <b>{item.title}</b>
                  <span className="mute">{item.sub}</span>
                </span>
              </button>
              {action(item)}
            </li>
          ))}
        </ul>
      )}
      {later > 0 && (
        <button type="button" className="text" onClick={() => setAll(!all)}>
          {all ? "Just today’s" : `${later} more for later`}
        </button>
      )}
    </section>
  );
}

const ROUND = 2 * Math.PI * 52;

/** This month's money as a ring. It closes when they match last month. */
function MonthRing() {
  const { slug, view } = useDashboard();
  const start = view.midnight(addMonths(view.today, 0));
  const month = view.sum(view.paidBetween(start, view.now + 1));
  const last = view.sum(view.paidBetween(view.midnight(addMonths(view.today, -1)), start));
  const share = last ? Math.min(1, month / last) : month ? 1 : 0;
  const before = formatDay(addMonths(view.today, -1), { month: "long" });
  return (
    <Link className="block ring" href={`/${slug}/business`}>
      <span className="dial">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" />
          {share > 0 && (
            <circle
              className="fill"
              cx="60"
              cy="60"
              r="52"
              strokeDasharray={`${share * ROUND} ${ROUND}`}
            />
          )}
        </svg>
        <span>
          <b className="num">{view.money(Math.round(month))}</b>
          <small>{formatDay(view.today, { month: "long" })}</small>
        </span>
      </span>
      <b>
        {!last
          ? month
            ? "Your first month of payments"
            : "Your first payment shows here"
          : month >= last
            ? `You’ve beaten ${before}`
            : `${view.money(Math.ceil(last - month))} to match ${before}`}
      </b>
    </Link>
  );
}

function ThisWeek() {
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

/** The newest kind words. A reason to smile, and to ask for the next one. */
function KindWords() {
  const { slug, state } = useDashboard();
  const review = Types.fill(state.page).reviews.find((r) => r.words && !r.hidden && r.stars >= 4);
  if (!review) return null;
  return (
    <Link className="block kind" href={`/${slug}/profile?tab=reviews`}>
      <span className="stars" role="img" aria-label={`${review.stars} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon key={star} name="star" className={star <= review.stars ? "on" : ""} />
        ))}
      </span>
      <q>{review.words}</q>
      <span className="mute">{review.name}</span>
    </Link>
  );
}

export function HomeScreen() {
  return (
    <div className="today">
      <Hello />
      <div className="todaycols">
        <div>
          <Week />
          <NextSession />
          <TodayList />
        </div>
        <div>
          <MonthRing />
          <ThisWeek />
          <KindWords />
        </div>
      </div>
    </div>
  );
}
