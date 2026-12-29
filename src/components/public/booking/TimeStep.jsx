"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import * as Time from "@/lib/domain/time";
import { formatDay, timeThere } from "@/lib/text";
import { daysOf, longDay, mondayOf } from "../days";
import { usePublicPage } from "../PublicPageProvider";
import { ErrorLine } from "./ErrorLine";

export function TimeStep({ service, choose, day, error, busy, onService, onDay, onTime }) {
  const { view, money } = usePublicPage();
  const free = daysOf(view, service);
  const days = Object.keys(free).sort();
  const [shift, setShift] = useState(0);
  const start = Time.addDays(mondayOf(day || view.today), shift * 7);
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => Time.addDays(start, i));
  const [monthA, monthZ] = [week[0], week[6]].map((d) => formatDay(d, { month: "long" }));
  const visible = week.includes(day) && !!free[day];
  const abroad =
    visible &&
    free[day].some((time) => timeThere(Time.toTs(day, time, view.timezone), view.timezone));

  function move(by) {
    const next = week.map((d) => Time.addDays(d, by * 7)).find((d) => free[d]);
    if (next) {
      setShift(0);
      onDay(next);
    } else setShift(shift + by);
  }

  return (
    <>
      {choose && view.services.length > 1 ? (
        <div className="opts" role="radiogroup" aria-label="Session">
          {view.services.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name="service"
                checked={option.id === service.id}
                onChange={() => {
                  setShift(0);
                  onService(option.id);
                }}
              />
              <span>
                <b>{option.name}</b>
                <span className="n">
                  {money(option.price)}, {option.minutes} min
                </span>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p className="chosen n">
          <b>{service.name}</b>, {money(service.price)}, {service.minutes} min
        </p>
      )}
      <ErrorLine>{error}</ErrorLine>
      {days.length ? (
        <>
          <div className="mo">
            <span>{monthA === monthZ ? monthA : `${monthA} to ${monthZ}`}</span>
            <div>
              <button
                type="button"
                aria-label="Week before"
                disabled={start <= mondayOf(days[0])}
                onClick={() => move(-1)}
              >
                <Icon name="left" />
              </button>
              <button
                type="button"
                aria-label="Week after"
                disabled={week[6] >= days[days.length - 1]}
                onClick={() => move(1)}
              >
                <Icon name="right" />
              </button>
            </div>
          </div>
          <div className="wk n">
            {week.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === day}
                aria-label={longDay(d) + (free[d] ? "" : ", no free times")}
                disabled={!free[d]}
                onClick={() => {
                  setShift(0);
                  onDay(d);
                }}
              >
                {formatDay(d, { weekday: "short" })}
                <b>{+d.slice(8)}</b>
              </button>
            ))}
          </div>
          <p className="dh">{visible ? longDay(day) : "No free times this week"}</p>
          {visible && (
            <>
              <div className="tm n">
                {free[day].map((time) => {
                  const there = timeThere(Time.toTs(day, time, view.timezone), view.timezone);
                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={busy}
                      aria-label={there ? `${time} UK time, ${there} your time` : undefined}
                      onClick={() => onTime(time)}
                    >
                      {time}
                      {there && <small>{there}</small>}
                    </button>
                  );
                })}
              </div>
              <p className="sm uk">
                {abroad ? "UK time in bold. Your local time is underneath." : "UK time"}
              </p>
            </>
          )}
        </>
      ) : (
        <p style={{ marginTop: 24 }}>
          There are no free times at the moment. Please check back soon.
        </p>
      )}
    </>
  );
}
