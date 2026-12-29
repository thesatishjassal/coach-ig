"use client";

import * as Store from "@/lib/domain/booking";
import { formatDay } from "@/lib/text";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";
import { PaymentTag } from "../../parts/PaymentTag";
import { StatusTag } from "../../parts/StatusTag";
import { BookingActions } from "./BookingActions";
import { FollowUp } from "./FollowUp";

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
        <BookingActions booking={booking} client={client} after={after} />
      )}
      {after && <FollowUp booking={booking} client={client} after={after} />}
    </>
  );
}
