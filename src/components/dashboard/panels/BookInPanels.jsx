"use client";

/** Booking someone in, moving a session, and blocking time. */
import { useState } from "react";
import { Field, Select, Switch } from "@/components/ui/Field";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { PanelTop, SaveForm } from "../parts";

function TimePicker({ day, time, minutes, onDay, onTime, ignore, asked }) {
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
function startOf(data, timezone) {
  const time = data.get("time");
  if (!time) throw new Error("Pick a time");
  return Store.toTs(String(data.get("day")), String(time), timezone);
}

export function NewBookingPanel({ clientId = "", day, time = "" }) {
  const { state, view, act, openPanel } = useDashboard();
  const services = state.services.filter((service) => service.on);
  const [client, setClient] = useState(clientId);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(day ?? view.today);
  const [picked, setPicked] = useState(time);
  const service = Store.byId(services, serviceId) ?? services[0];

  if (!service) {
    return (
      <>
        <PanelTop title="Book someone in" />
        <p className="empty">Add a session or switch one on first.</p>
        <button type="button" className="btn main" onClick={() => openPanel({ kind: "session" })}>
          New session
        </button>
      </>
    );
  }

  async function save(data) {
    const result = await act("addBooking", {
      clientId: client,
      client: { name: data.get("name"), email: data.get("email"), phone: data.get("phone") },
      serviceId: service.id,
      start: startOf(data, view.tz),
      paid: data.has("paid"),
    });
    openPanel({ kind: "booking", id: result.bookingId, after: "booked" });
  }

  return (
    <>
      <PanelTop title="Book someone in" />
      <SaveForm sticky={false} submit="Book in" submitClass="btn main full" onSave={save}>
        <Select label="Client" value={client} onChange={(event) => setClient(event.target.value)}>
          <option value="">New client</option>
          {[...state.clients]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </Select>
        {!client && (
          <>
            <Field label="Name" name="name" autoComplete="off" />
            <div className="pair">
              <Field label="Phone" name="phone" type="tel" autoComplete="off" />
              <Field label="Email" name="email" type="email" autoComplete="off" />
            </div>
          </>
        )}
        <Select
          label="Session"
          value={service.id}
          onChange={(event) => setServiceId(event.target.value)}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}, {s.minutes} min, {view.money(s.price)}
            </option>
          ))}
        </Select>
        <TimePicker
          day={date}
          time={picked}
          minutes={service.minutes}
          onDay={setDate}
          onTime={setPicked}
          asked={picked}
        />
        <Switch name="paid" label="Already paid" />
      </SaveForm>
    </>
  );
}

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

function LengthSelect({ label }) {
  return (
    <Select label={label} name="length" defaultValue="60">
      <option value="30">30 min</option>
      <option value="60">1 hour</option>
      <option value="120">2 hours</option>
      <option value="240">4 hours</option>
    </Select>
  );
}

function useBlock() {
  const { view, act, tell, closePanel } = useDashboard();
  return async (day, time, data) => {
    const start = Store.toTs(day, time, view.tz);
    await act("block", { start, end: start + Number(data.get("length")) * Store.MIN });
    closePanel();
    tell("Time blocked");
  };
}

/** An empty time tapped in the calendar. */
export function SlotPanel({ day, time }) {
  const { view, openPanel } = useDashboard();
  const block = useBlock();
  return (
    <>
      <PanelTop title={`${view.longDay(day)}, ${time}`} />
      <button
        type="button"
        className="btn main full"
        onClick={() => openPanel({ kind: "new", day, time })}
      >
        Book someone in
      </button>
      <hr />
      <SaveForm
        sticky={false}
        submit="Block time"
        submitClass="btn"
        onSave={(data) => block(day, time, data)}
      >
        <LengthSelect label="Or block this time for" />
      </SaveForm>
    </>
  );
}

export function BlockPanel() {
  const { view } = useDashboard();
  const block = useBlock();
  return (
    <>
      <PanelTop title="Block time" />
      <SaveForm
        sticky={false}
        submit="Block time"
        submitClass="btn main full"
        onSave={(data) => block(String(data.get("day")), String(data.get("time")), data)}
      >
        <Field
          label="Day"
          name="day"
          type="date"
          defaultValue={view.today}
          min={view.today}
          required
        />
        <div className="pair">
          <Field label="From" name="time" type="time" defaultValue="09:00" required />
          <LengthSelect label="For" />
        </div>
      </SaveForm>
    </>
  );
}

export function BlockedPanel({ id }) {
  const { state, view, act, run, tell, closePanel } = useDashboard();
  const block = Store.byId(state.hours.blocks, id);
  if (!block) return <PanelTop title="This time is open" />;
  return (
    <>
      <PanelTop
        title="Blocked time"
        sub={`${view.longDay(view.day(block.start))}, ${view.time(block.start)} to ${view.time(block.end)}`}
      />
      <p style={{ marginBottom: 18 }}>Clients can’t book this time.</p>
      <button
        type="button"
        className="btn main"
        onClick={() =>
          run(async () => {
            await act("unblock", { id });
            closePanel();
            tell("Time opened again");
          })
        }
      >
        Open it again
      </button>
    </>
  );
}
