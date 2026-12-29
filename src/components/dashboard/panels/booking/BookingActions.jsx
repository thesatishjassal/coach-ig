"use client";

import { useDashboard } from "../../DashboardProvider";
import { ExternalButton } from "../../parts/ExternalButton";
import { MessageButton } from "../../parts/MessageButton";
import { useChange } from "./use-change";

export function BookingActions({ booking, client, after }) {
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
