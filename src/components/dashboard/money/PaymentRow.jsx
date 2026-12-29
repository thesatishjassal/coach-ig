"use client";

import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { useDashboard } from "../DashboardProvider";

/** One payment. Tapping it opens the booking, and the icon opens its invoice. */
export function PaymentRow({ booking, unpaid }) {
  const { view, openPanel } = useDashboard();
  const { name } = view.client(booking.clientId);
  return (
    <li>
      <button
        type="button"
        className="tap"
        onClick={() => openPanel({ kind: "booking", id: booking.id })}
      >
        <Avatar name={name} />
        <span>
          <b>{name}</b>
          <span className="mute">
            {booking.service},{" "}
            {unpaid || !booking.paidAt
              ? view.dayName(view.day(booking.start))
              : `paid ${view.midDay(booking.paidAt)}`}
          </span>
        </span>
        <b className="num">{view.money(booking.price)}</b>
      </button>
      {booking.invoice && (
        <button
          type="button"
          className="ico"
          aria-label={`Invoice ${booking.invoice.no}`}
          onClick={() => openPanel({ kind: "invoice", id: booking.id })}
        >
          <Icon name="invoice" />
        </button>
      )}
    </li>
  );
}
