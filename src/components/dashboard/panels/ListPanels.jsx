"use client";

import { Avatar } from "@/components/ui/Avatar";
import { TextArea } from "@/components/ui/Field";
import * as Store from "@/lib/domain/booking";
import { formatDay, plural, whatsappLink } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton, PanelTop, PaymentTag, RowButton, SaveForm, StatusTag } from "../parts";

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

/** The plus button: put something in the calendar. */
export function CreatePanel() {
  const { openPanel } = useDashboard();
  return (
    <>
      <PanelTop title="Add to your calendar" />
      <ul className="feed">
        <RowButton
          icon="booking"
          title="Booking"
          sub="Book someone in yourself"
          onClick={() => openPanel({ kind: "new" })}
        />
        <RowButton
          icon="clock"
          title="Blocked time"
          sub="Keep an hour or more free"
          onClick={() => openPanel({ kind: "block" })}
        />
      </ul>
    </>
  );
}

export function AskReviewPanel() {
  const { view, act, run, openPanel } = useDashboard();
  const list = view.sorted
    .filter((b) => view.status(b) === "done" && !b.reviewed)
    .reverse()
    .slice(0, 12);
  return (
    <>
      <PanelTop title="Ask for a review" />
      {list.length ? (
        <ul className="feed">
          {list.map((booking) => {
            const { name } = view.client(booking.clientId);
            return (
              <li key={booking.id}>
                <button
                  type="button"
                  className="tap"
                  onClick={() =>
                    run(async () => {
                      await act("reviewLink", { id: booking.id });
                      openPanel({ kind: "booking", id: booking.id, after: "review" });
                    })
                  }
                >
                  <Avatar name={name} />
                  <span>
                    <b>{name}</b>
                    <span className="mute">
                      {booking.service}, {view.midText(booking.start)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">When a session is finished, you can ask for a review here.</p>
      )}
    </>
  );
}
