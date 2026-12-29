"use client";

import { TextArea } from "@/components/ui/Field";
import * as Store from "@/lib/domain/booking";
import { formatDay, plural, whatsappLink } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton } from "../parts/ExternalButton";
import { PanelTop } from "../parts/PanelTop";
import { PaymentTag } from "../parts/PaymentTag";
import { SaveForm } from "../parts/SaveForm";
import { StatusTag } from "../parts/StatusTag";

export function ClientPanel({ id }) {
  const { state, view, act, tell, openPanel } = useDashboard();
  const client = Store.byId(state.clients, id);
  if (!client) return <PanelTop title="That client no longer exists" />;
  const bookings = view.sorted.filter((b) => b.clientId === id).reverse();

  return (
    <>
      <PanelTop
        title={client.name}
        sub={
          client.since &&
          `Client since ${formatDay(view.day(client.since), { month: "long", year: "numeric" })}`
        }
      />
      <div className="acts">
        <ExternalButton href={whatsappLink(client.phone, view.words("hello", client))}>
          WhatsApp
        </ExternalButton>
        <ExternalButton href={view.emailLink(client)}>Email</ExternalButton>
        {client.phone && (
          <a className="btn" href={`tel:${client.phone.replace(/\s/g, "")}`}>
            Call
          </a>
        )}
        <button
          type="button"
          className="btn main"
          onClick={() => openPanel({ kind: "new", clientId: id })}
        >
          Book in
        </button>
      </div>
      <hr />
      <SaveForm
        sticky={false}
        submit="Save note"
        submitClass="btn"
        onSave={async (data) => {
          await act("saveNote", { id, note: data.get("note") });
          tell("Saved");
        }}
      >
        <TextArea
          label="Private note"
          name="note"
          defaultValue={client.note}
          hint="Only you see this."
        />
      </SaveForm>
      <hr />
      <h2>{plural(bookings.length, "booking")}</h2>
      <ul className="lines">
        {bookings.map((booking) => {
          const refundDue = booking.payment === "paid" && booking.status === "cancelled";
          return (
            <li key={booking.id}>
              <button
                type="button"
                className="line"
                style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}
                onClick={() => openPanel({ kind: "booking", id: booking.id })}
              >
                <span>
                  <b>{booking.service}</b>
                  <span className="mute num">{view.whenText(booking.start)}</span>
                </span>
                {booking.status !== "booked" && !refundDue ? (
                  <StatusTag booking={booking} />
                ) : (
                  <PaymentTag booking={booking} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
