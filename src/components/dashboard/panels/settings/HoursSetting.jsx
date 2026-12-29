"use client";

import { useState } from "react";
import { Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { DAYS, hhmm, mins } from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "./use-save";

const DAY_NAMES = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function NumberSelect({ label, name, value, options }) {
  const all = options.some(([option]) => option === value)
    ? options
    : [...options, [value, String(value)]];
  return (
    <Select label={label} name={name} defaultValue={value}>
      {all.map(([option, text]) => (
        <option key={option} value={option}>
          {text}
        </option>
      ))}
    </Select>
  );
}

/** A sensible next stretch of hours after the ones already there. */
function nextRange(ranges) {
  const last = ranges.at(-1)?.[1];
  if (!last) return ["09:00", "17:00"];
  const start = last < "20:00" ? hhmm(mins(last) + 60) : "09:00";
  return [start, hhmm(Math.min(1425, mins(start) + 180))];
}

export function HoursSetting() {
  const { account, hours } = useDashboard().state;
  const save = useSave();
  const [week, setWeek] = useState(hours.week);
  const setDay = (day, ranges) => setWeek({ ...week, [day]: ranges });
  return (
    <SaveForm
      onSave={(data) =>
        save("saveHours", {
          ...Object.fromEntries(data),
          takingBookings: account.takingBookings,
          week,
        })
      }
    >
      {DAYS.map((day) => (
        <div className="day" key={day}>
          <span className="sw">{DAY_NAMES[day]}</span>
          <div className="times">
            {week[day].map(([start, end], index) => {
              const set = (range) =>
                setDay(
                  day,
                  week[day].map((old, i) => (i === index ? range : old)),
                );
              return (
                <div className="rng" key={index}>
                  <input
                    type="time"
                    aria-label={`${DAY_NAMES[day]} start`}
                    value={start}
                    onChange={(event) => set([event.target.value, end])}
                  />
                  <span>to</span>
                  <input
                    type="time"
                    aria-label={`${DAY_NAMES[day]} finish`}
                    value={end}
                    onChange={(event) => set([start, event.target.value])}
                  />
                  <button
                    type="button"
                    className="btn icon"
                    aria-label="Remove these hours"
                    onClick={() =>
                      setDay(
                        day,
                        week[day].filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
              );
            })}
            {!week[day].length && <span className="none">Closed</span>}
          </div>
          <button
            type="button"
            className="text"
            onClick={() => setDay(day, [...week[day], nextRange(week[day])])}
          >
            Add hours
          </button>
        </div>
      ))}
      <div style={{ height: 20 }} />
      <NumberSelect
        label="Gap between sessions"
        name="gap"
        value={hours.gap}
        options={[
          [0, "None"],
          [5, "5 min"],
          [10, "10 min"],
          [15, "15 min"],
          [30, "30 min"],
        ]}
      />
      <NumberSelect
        label="Shortest notice"
        name="noticeHours"
        value={hours.noticeHours}
        options={[
          [1, "1 hour"],
          [4, "4 hours"],
          [12, "12 hours"],
          [24, "1 day"],
          [48, "2 days"],
        ]}
      />
      <NumberSelect
        label="How far ahead"
        name="aheadDays"
        value={hours.aheadDays}
        options={[
          [14, "2 weeks"],
          [30, "1 month"],
          [60, "2 months"],
          [90, "3 months"],
        ]}
      />
    </SaveForm>
  );
}
