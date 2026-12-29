"use client";

import { firstName } from "@/lib/text";
import { useDashboard } from "../../DashboardProvider";
import { MessageButton } from "../../parts/MessageButton";
import { RefundButton } from "./RefundButton";
import { useChange } from "./use-change";

const NO_CONTACT = <p className="mute">Add a phone number or email to message them from here.</p>;

function Ask({ children, actions }) {
  return (
    <div className="ask">
      <p style={actions ? undefined : { margin: 0 }}>{children}</p>
      {actions}
    </div>
  );
}

/** What comes next: telling the client, or checking before something that can't be undone. */
export function FollowUp({ booking, client, after }) {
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
                    await ask("refund", booking.id);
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
