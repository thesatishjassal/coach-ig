/** The bars behind the income charts: days, weeks or months. */
import * as Store from "./domain/booking";
import { formatDay } from "./text";

const MONTHS = { month: 1, quarter: 3, year: 12 };

/** The first day of the month, n months away. */
export function addMonths(day, n) {
  const month = +day.slice(0, 4) * 12 + +day.slice(5, 7) - 1 + n;
  return `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}-01`;
}

export const monthsIn = (period) => MONTHS[period];

export const periodRange = (today, period) => [
  addMonths(today, 1 - MONTHS[period]),
  addMonths(today, 1),
];

export function periodBars(today, period, total) {
  const [from, to] = periodRange(today, period);
  const bars = [];
  const add = (start, end, label, title, key) =>
    bars.push({ from: start, to: end, label, title, key, value: total(start, end) });

  if (period === "month") {
    for (let day = from; day < to; day = Store.addDays(day, 1)) {
      const n = +day.slice(8);
      const title = formatDay(day, { weekday: "short", day: "numeric", month: "long" });
      add(day, Store.addDays(day, 1), String(n), title, n === 1 || n % 7 === 0);
    }
  } else if (period === "quarter") {
    for (
      let day = Store.addDays(from, -Store.weekday(from));
      day < to;
      day = Store.addDays(day, 7)
    ) {
      const end = Store.addDays(day, 7);
      add(
        day < from ? from : day,
        end > to ? to : end,
        formatDay(day, { day: "numeric", month: "short" }),
        `Week of ${formatDay(day, { day: "numeric", month: "long" })}`,
        bars.length % 4 === 0,
      );
    }
  } else {
    for (let day = from; day < to; day = addMonths(day, 1)) {
      const title = formatDay(day, { month: "long", year: "numeric" });
      add(day, addMonths(day, 1), formatDay(day, { month: "short" }), title, bars.length % 3 === 2);
    }
  }
  return bars;
}
