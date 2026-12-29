"use client";

import { useRef } from "react";
import { copyText } from "@/lib/browser";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { PanelTop } from "../parts/PanelTop";

/** One invoice, or the latest when no booking is given. */
export function InvoicePanel({ id, credit }) {
  const { slug, state, view, tell, openPanel } = useDashboard();
  const paper = useRef(null);
  const booking = id
    ? Store.byId(state.bookings, id)
    : state.bookings
        .filter((b) => b.invoice)
        .sort((a, b) => ((a.invoice?.at ?? "") < (b.invoice?.at ?? "") ? 1 : -1))[0];
  if (!booking?.invoice) {
    return (
      <PanelTop
        title="No invoices yet"
        sub="Your first invoice appears after your first payment."
      />
    );
  }
  const isCredit = !!credit && !!booking.credit;
  const path = `/${slug}/invoice/${booking.invoice.key}`;

  return (
    <>
      <PanelTop
        title={isCredit ? `Credit note ${booking.credit?.no}` : `Invoice ${booking.invoice.no}`}
        sub={view.client(booking.clientId).name}
      />
      <div className="paper">
        <iframe ref={paper} title="Invoice" src={`${path}?embed=1${isCredit ? "&credit=1" : ""}`} />
      </div>
      <div className="acts">
        <button
          type="button"
          className="btn main"
          onClick={() => paper.current?.contentWindow?.print()}
        >
          Save as PDF or print
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => copyText(view.absolute(path) + (isCredit ? "?credit=1" : ""), tell)}
        >
          Copy link
        </button>
        {booking.credit && (
          <button
            type="button"
            className="btn wide"
            onClick={() => openPanel({ kind: "invoice", id: booking.id, credit: !isCredit })}
          >
            {isCredit ? "See the invoice" : "See the credit note"}
          </button>
        )}
      </div>
    </>
  );
}
