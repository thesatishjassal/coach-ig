"use client";

import * as Store from "@/lib/domain/booking";
import { firstName, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

export function Hello() {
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
