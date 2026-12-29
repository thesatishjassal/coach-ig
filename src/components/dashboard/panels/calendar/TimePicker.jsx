"use client";

import { Field } from "@/components/ui/Field";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";

export function TimePicker({ day, time, minutes, onDay, onTime, ignore, asked }) {
  const { state, view } = useDashboard();
  const times = Store.openTimes(state, day, minutes, view.now, ignore);
  if (asked && !times.includes(asked)) {
    const at = Store.toTs(day, asked, view.tz);
    if (at > view.now && !Store.clash(state, at, at + minutes * Store.MIN, ignore))
      times.push(asked);
  }
  times.sort();
  return (
    <>
      <Field
        label="Day"
        type="date"
        name="day"
        value={day}
        min={view.today}
        required
        onChange={(event) => event.target.value && onDay(event.target.value)}
      />
      <div className="f" role="group" aria-label="Time">
        <span className="lab">Time</span>
        {times.length ? (
          <div className="slots">
            {times.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="time"
                  value={option}
                  required
                  checked={option === time}
                  onChange={() => onTime(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="mute">No free times this day. Try another.</p>
        )}
      </div>
    </>
  );
}

/** Reads the picked time from the form, so one that has since gone can't be sent. */
export function startOf(data, timezone) {
  const time = data.get("time");
  if (!time) throw new Error("Pick a time");
  return Store.toTs(String(data.get("day")), String(time), timezone);
}
