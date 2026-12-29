import { addDays, weekday } from "@/lib/domain/time";
import { formatDay } from "@/lib/text";

export const shortDay = (day) =>
  formatDay(day, { weekday: "short", day: "numeric", month: "short" });
export const longDay = (day) => formatDay(day, { weekday: "long", day: "numeric", month: "long" });

export const mondayOf = (day) => addDays(day, -weekday(day));

/** The free times for one session, by day. */
export const daysOf = (view, service) => view.slots[service.minutes] ?? {};
