"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { formatDay } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { PageHead } from "../parts/PageHead";

/** Height of one hour, in pixels. */
const HOUR = 60;

export function CalendarScreen() {
  const { state, view, openPanel, tell } = useDashboard();
  const [chosen, setChosen] = useState(null);
  const { today, now } = view;
  const selected = chosen ?? today;
  const monday = Store.addDays(selected, -Store.weekday(selected));
  const days = Store.DAYS.map((_, index) => Store.addDays(monday, index));

  const minuteOf = (at) => Store.mins(view.time(at));
  const lengthOf = (start, end) => (Date.parse(end) - Date.parse(start)) / Store.MIN;
  const bookings = state.bookings.filter(
    (b) => b.status !== "cancelled" && days.includes(view.day(b.start)),
  );
  const blocks = state.hours.blocks.filter((block) => days.includes(view.day(block.start)));

  /* show working hours, stretched to fit anything outside them */
  const ranges = [
    [540, 1020],
    ...Object.values(state.hours.week).flatMap((day) =>
      day.map(([a, z]) => [Store.mins(a), Store.mins(z)]),
    ),
    ...bookings.map((b) => [minuteOf(b.start), minuteOf(b.start) + b.minutes]),
    ...blocks.map((b) => [minuteOf(b.start), minuteOf(b.start) + lengthOf(b.start, b.end)]),
  ];
  const from = Math.floor(Math.min(...ranges.map(([a]) => a)) / 60) * 60;
  const to = Math.ceil(Math.min(1440, Math.max(...ranges.map(([, z]) => z))) / 60) * 60;
  const y = (minute) => ((minute - from) / 60) * HOUR;
  const box = (minute, length) => ({
    top: y(minute) + 1,
    height: Math.max(20, (length / 60) * HOUR - 2),
  });
  const hours = [];
  for (let minute = from + 60; minute < to; minute += 60) hours.push(minute);

  function pickTime(event, day) {
    if (event.target.closest("button")) return;
    const offset = event.clientY - event.currentTarget.getBoundingClientRect().top;
    const minute = Math.min(1410, Math.max(0, from + Math.floor((offset / HOUR) * 2) * 30));
    const time = Store.hhmm(minute);
    if (Store.toTs(day, time, view.tz) <= now) tell("That time has passed");
    else openPanel({ kind: "slot", day, time });
  }

  const title = `${formatDay(days[0], { day: "numeric", month: "short" })} to ${formatDay(days[6], { day: "numeric", month: "short", year: "numeric" })}`;
  return (
    <>
      <PageHead title={title}>
        <button
          type="button"
          className="btn icon"
          aria-label="Week before"
          onClick={() => setChosen(Store.addDays(selected, -7))}
        >
          <Icon name="left" />
        </button>
        <button type="button" className="btn" onClick={() => setChosen(null)}>
          Today
        </button>
        <button
          type="button"
          className="btn icon"
          aria-label="Week after"
          onClick={() => setChosen(Store.addDays(selected, 7))}
        >
          <Icon name="right" />
        </button>
      </PageHead>
      <div className="cal">
        <div className="days">
          <div className="gap" />
          {days.map((day) => (
            <button
              key={day}
              type="button"
              className={`${day === today ? "is" : ""} ${day === selected ? "on" : ""}`}
              aria-label={view.longDay(day)}
              onClick={() => setChosen(day)}
            >
              {formatDay(day, { weekday: "short" })}
              <b className="num">{+day.slice(8)}</b>
            </button>
          ))}
        </div>
        <div className="grid" style={{ height: y(to) }}>
          <div className="hrs">
            {hours.map((minute) => (
              <span key={minute} className="num" style={{ top: y(minute) }}>
                {Store.hhmm(minute)}
              </span>
            ))}
          </div>
          {days.map((day, index) => {
            const off = Store.isOff(state, day);
            const current = minuteOf(now);
            return (
              <div
                key={day}
                className={`col ${day === selected ? "on" : ""}`}
                onClick={(event) => pickTime(event, day)}
              >
                {!off &&
                  state.hours.week[Store.DAYS[index]].map(([a, z]) => (
                    <i
                      key={a}
                      className="open"
                      style={{
                        top: y(Store.mins(a)),
                        height: ((Store.mins(z) - Store.mins(a)) / 60) * HOUR,
                      }}
                    />
                  ))}
                {hours.map((minute) => (
                  <i key={minute} className="hr" style={{ top: y(minute) }} />
                ))}
                {off && <span className="offl">{off.label}</span>}
                {blocks
                  .filter((block) => view.day(block.start) === day)
                  .map((block) => (
                    <button
                      key={block.id}
                      type="button"
                      className="ev blk"
                      style={box(minuteOf(block.start), lengthOf(block.start, block.end))}
                      onClick={() => openPanel({ kind: "blocked", id: block.id })}
                    >
                      Blocked
                    </button>
                  ))}
                {bookings
                  .filter((booking) => view.day(booking.start) === day)
                  .map((booking) => {
                    const status = view.status(booking);
                    const owes = booking.payment === "unpaid" && booking.price > 0;
                    const { name } = view.client(booking.clientId);
                    const short = booking.minutes < 40;
                    return (
                      <button
                        key={booking.id}
                        type="button"
                        className={`ev ${status === "done" || status === "no-show" ? "past" : owes ? "un" : ""}`}
                        style={box(minuteOf(booking.start), booking.minutes)}
                        aria-label={`${name}, ${booking.service}, ${view.whenText(booking.start)}`}
                        onClick={() => openPanel({ kind: "booking", id: booking.id })}
                      >
                        <em>
                          {short && `${view.time(booking.start)} `}
                          {name}
                        </em>
                        {!short && (
                          <span>
                            {view.time(booking.start)}
                            {owes ? ", not paid" : ` ${booking.service}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                {day === today && current > from && current < to && (
                  <i className="nowl" style={{ top: y(current) }} />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="mute small" style={{ marginTop: 12 }}>
        Tap an empty time to book someone in or block it.
      </p>
    </>
  );
}
