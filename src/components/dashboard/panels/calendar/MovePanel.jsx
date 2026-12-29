"use client";

import { useState } from "react";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";
import { SaveForm } from "../../parts/SaveForm";
import { startOf, TimePicker } from "./TimePicker";

export function MovePanel({ id }) {
  const { state, view, act, openPanel } = useDashboard();
  const booking = Store.byId(state.bookings, id);
  const [date, setDate] = useState(booking ? view.day(booking.start) : view.today);
  const [time, setTime] = useState("");
  if (!booking) return <PanelTop title="That booking no longer exists" />;

  async function save(data) {
    await act("moveBooking", { id, start: startOf(data, view.tz) });
    openPanel({ kind: "booking", id, after: "moved" });
  }

  return (
    <>
      <PanelTop
        title="Move session"
        sub={`${view.client(booking.clientId).name}, now ${view.midText(booking.start)}`}
      />
      <SaveForm
        sticky={false}
        submit="Move session"
        onSave={save}
        extra={
          <button type="button" className="btn" onClick={() => openPanel({ kind: "booking", id })}>
            Back
          </button>
        }
      >
        <TimePicker
          day={date}
          time={time}
          minutes={booking.minutes}
          onDay={setDate}
          onTime={setTime}
          ignore={id}
        />
      </SaveForm>
    </>
  );
}
