"use client";

import { useState } from "react";
import * as Store from "@/lib/domain/booking";
import { firstName, formatDay } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton, MessageButton, PanelTop, PaymentTag, StatusTag } from "../parts";

const NO_CONTACT = <p className="mute">Add a phone number or email to message them from here.</p>;

function Ask({ children, actions }) {
  return (
    <div className="ask">
      <p style={actions ? undefined : { margin: 0 }}>{children}</p>
      {actions}
    </div>
  );
}

/** Saves one change to a booking, then says so. */
function useChange(booking) {
  const { act, run, tell, openPanel } = useDashboard();
  return (action, said, extra = {}) =>
    run(async () => {
      await act(action, { id: booking.id, ...extra });
      openPanel({ kind: "booking", id: booking.id });
      tell(said);
    });
}

/** What comes next: telling the client, or checking before something that can't be undone. */
function FollowUp({ booking, client, after }) {
  const { view, act, ask, run, tell, openPanel } = useDashboard();
  const change = useChange(booking);
  const first = firstName(client.name);
  const price = view.money(booking.price);
  const back = () => openPanel({ kind: "booking", id: booking.id });

  switch (after) {
    case "moved":
    case "cancelled":
    case "booked": {
      const done = { moved: "Moved.", cancelled: "Cancelled.", booked: "Booked." }[after];
      if (view.emailsItself(booking, after === "booked" ? "confirm" : after)) {
        return (
          <Ask>
            {done} An email is on its way to {first}.
          </Ask>
        );
      }
      return (
        <Ask
          actions={
            <MessageButton
              client={client}
              kind={after}
              booking={booking}
              className="main"
              fallback={NO_CONTACT}
            />
          }
        >
          {done} {first} hasn’t been told yet.
        </Ask>
      );
    }
    case "review":
      return (
        <Ask
          actions={
            <MessageButton
              client={client}
              kind="review"
              booking={booking}
              className="main"
              fallback={NO_CONTACT}
            />
          }
        >
          Send {first} a link to leave stars and a few words. It shows on your page once they send
          it.
        </Ask>
      );
    case "cancel":
      return (
        <Ask
          actions={
            <div className="row">
              <button
                type="button"
                className="btn bad"
                onClick={() =>
                  run(async () => {
                    await act("cancelBooking", { id: booking.id });
                    openPanel({ kind: "booking", id: booking.id, after: "cancelled" });
                  })
                }
              >
                Yes, cancel it
              </button>
              <button type="button" className="btn" onClick={back}>
                Keep it
              </button>
            </div>
          }
        >
          Cancel this session?
          {booking.payment === "paid" &&
            booking.price > 0 &&
            (view.paidOnline(booking)
              ? ` You can refund ${price} in one tap after.`
              : ` You’ll need to refund ${price} yourself.`)}
        </Ask>
      );
    case "refund":
      return view.paidOnline(booking) ? (
        <Ask
          actions={
            <div className="row">
              <RefundButton
                label={`Refund ${price}`}
                onRefund={() =>
                  run(async () => {
                    await ask("refund", { id: booking.id });
                    back();
                    tell("Refund sent");
                  })
                }
              />
              <button type="button" className="btn" onClick={back}>
                Not yet
              </button>
            </div>
          }
        >
          Send {price} back to {first}? It goes to the{" "}
          {booking.captureId ? "PayPal account" : "card"} they paid with and can’t be undone.
        </Ask>
      ) : (
        <Ask
          actions={
            <div className="row">
              <button
                type="button"
                className="btn main"
                onClick={() => change("markRefunded", "Marked as refunded")}
              >
                Yes, it’s refunded
              </button>
              <button type="button" className="btn" onClick={back}>
                Not yet
              </button>
            </div>
          }
        >
          This one wasn’t paid through your booking page, so send the {price} back yourself first.
          This only updates your records.
        </Ask>
      );
  }
}

/** Money only moves once, however many times it's tapped. */
function RefundButton({ label, onRefund }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn main"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await onRefund();
        setBusy(false);
      }}
    >
      {busy ? "Sending…" : label}
    </button>
  );
}

function Actions({ booking, client, after }) {
  const { view, act, run, openPanel } = useDashboard();
  const change = useChange(booking);
  const { id } = booking;
  const status = view.status(booking);
  const cancelled = booking.status === "cancelled";
  const owes = booking.payment === "unpaid" && booking.price > 0 && !cancelled;
  const refundDue = booking.payment === "paid" && cancelled;

  return (
    <div className="acts">
      {(status === "upcoming" || status === "now") && (
        <ExternalButton href={view.joinLink(booking)} className="main wide">
          Join
        </ExternalButton>
      )}
      {owes && (
        <>
          <MessageButton
            client={client}
            kind="unpaid"
            booking={booking}
            className="wide"
            label={(how) => `Ask for payment ${how === "WhatsApp" ? "on WhatsApp" : "by email"}`}
          />
          <button
            type="button"
            className="btn wide"
            onClick={() => change("markPaid", "Marked as paid")}
          >
            Mark as paid
          </button>
        </>
      )}
      {refundDue && (
        <button
          type="button"
          className="btn main wide"
          onClick={() => openPanel({ kind: "booking", id, after: "refund" })}
        >
          {view.paidOnline(booking) ? `Refund ${view.money(booking.price)}` : "Mark as refunded"}
        </button>
      )}
      {booking.wa && booking.status === "booked" && (
        <button
          type="button"
          className="btn wide"
          onClick={() => change("stopWhatsapp", "No more WhatsApp messages")}
        >
          Stop WhatsApp messages
        </button>
      )}
      {booking.invoice ? (
        <button
          type="button"
          className="btn wide"
          onClick={() => openPanel({ kind: "invoice", id, credit: !!booking.credit })}
        >
          {booking.credit ? "Credit note" : "Invoice"}
        </button>
      ) : (
        booking.payment === "paid" &&
        booking.price > 0 && (
          <button
            type="button"
            className="btn wide"
            onClick={() => change("makeInvoice", "Invoice made")}
          >
            Make an invoice
          </button>
        )
      )}
      {!after && !owes && (
        <>
          <MessageButton client={client} kind="hello" booking={booking} />
          <ExternalButton href={view.emailLink(client)}>Email</ExternalButton>
        </>
      )}
      {booking.status === "booked" && status !== "done" && (
        <>
          <button type="button" className="btn" onClick={() => openPanel({ kind: "move", id })}>
            Move
          </button>
          <button
            type="button"
            className="btn bad"
            onClick={() => openPanel({ kind: "booking", id, after: "cancel" })}
          >
            Cancel
          </button>
        </>
      )}
      {status === "done" && !after && !booking.reviewed && (
        <button
          type="button"
          className="btn wide"
          onClick={() =>
            run(async () => {
              await act("reviewLink", { id });
              openPanel({ kind: "booking", id, after: "review" });
            })
          }
        >
          Ask for a review
        </button>
      )}
      {(status === "done" || status === "now") && (
        <button
          type="button"
          className="btn wide"
          onClick={() => change("noShow", "Marked as a no-show", { on: true })}
        >
          They didn’t show up
        </button>
      )}
      {status === "no-show" && (
        <button type="button" className="btn wide" onClick={() => change("noShow", "Changed back")}>
          They did show up
        </button>
      )}
    </div>
  );
}

export function BookingPanel({ id, after }) {
  const { state, view, openPanel } = useDashboard();
  const booking = Store.byId(state.bookings, id);
  if (!booking) return <PanelTop title="That booking no longer exists" />;
  const client = view.client(booking.clientId);
  const date = formatDay(view.day(booking.start), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <PanelTop
        title={booking.service}
        sub={
          <button
            type="button"
            className="text"
            style={{ minHeight: 32 }}
            onClick={() => openPanel({ kind: "client", id: client.id })}
          >
            {client.name}
          </button>
        }
      />
      <div className="row">
        <StatusTag booking={booking} />
        <PaymentTag booking={booking} />
      </div>
      <dl className="facts">
        <dt>When</dt>
        <dd>
          {date}
          <br />
          {view.time(booking.start)} to {view.time(Store.end(booking))}
        </dd>
        <dt>Price</dt>
        <dd>
          {view.money(booking.price)}
          {booking.payment === "paid" && booking.paidAt && `, paid ${view.midDay(booking.paidAt)}`}
        </dd>
        {client.phone && (
          <>
            <dt>Phone</dt>
            <dd>{client.phone}</dd>
          </>
        )}
        {client.email && (
          <>
            <dt>Email</dt>
            <dd>{client.email}</dd>
          </>
        )}
      </dl>
      {after !== "cancel" && after !== "refund" && (
        <Actions booking={booking} client={client} after={after} />
      )}
      {after && <FollowUp booking={booking} client={client} after={after} />}
    </>
  );
}
