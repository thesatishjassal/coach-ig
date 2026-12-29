"use client";

import { useState } from "react";
import { Field, Select, Switch } from "@/components/ui/Field";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";
import { SaveForm } from "../../parts/SaveForm";
import { startOf, TimePicker } from "./TimePicker";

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
