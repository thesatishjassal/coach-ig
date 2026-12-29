/** Days and times, always in the coach's own time zone. */
export const MIN = 60000,
  DAY = 86400000;

const clocks = {};
/** How far ahead of UTC a time zone is at one moment. Slow, as the browser or Node looks it up. */
function askOffset(ts, tz) {
  clocks[tz] ??= new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p = {};
  for (const { type, value } of clocks[tz].formatToParts(new Date(ts))) p[type] = +value;
  const there = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return there - Math.floor(ts / 1000) * 1000;
}

const offsets = {};
/** The same, but looked up once a day and remembered. Only on the days the clocks change is it asked each time. */
function offset(ts, tz) {
  const known = (offsets[tz] ??= new Map());
  const day = Math.floor(ts / DAY);
  let ahead = known.get(day);
  if (ahead === undefined) {
    const from = askOffset(day * DAY, tz);
    ahead = from === askOffset((day + 1) * DAY - 1, tz) ? from : null;
    if (known.size > 5000) known.clear();
    known.set(day, ahead);
  }
  return ahead ?? askOffset(ts, tz);
}

const local = (ts, tz) => new Date(ts + offset(ts, tz)).toISOString();
/** 2027-01-05 */
export const dayOf = (ts, tz) => local(ts, tz).slice(0, 10);
/** 09:30 */
export const timeOf = (ts, tz) => local(ts, tz).slice(11, 16);
/** The moment it's this day and time there. */
export function toTs(day, time, tz) {
  const g = Date.parse(day + "T" + time + ":00Z");
  return g - offset(g - offset(g, tz), tz);
}

export const addDays = (day, n) =>
  new Date(Date.parse(day + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
export const weekday = (day) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7; // 0 = Monday
export const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
export const hhmm = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
