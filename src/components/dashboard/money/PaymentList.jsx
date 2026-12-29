"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { downloadCsv } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { PaymentRow } from "./PaymentRow";
import { paymentsTable } from "./payments-table";

const FILTERS = [
  ["all", "Paid"],
  ["due", "To sort out"],
  ["refunded", "Refunded"],
];
const NOTHING = {
  all: "No payments in this period yet.",
  due: "Everyone has paid and there’s nothing to refund.",
  refunded: "No refunds.",
};
const FIRST = 12;

/** Every payment between two moments, with what still has to be paid or refunded one tap away. */
export function PaymentList({ from, to, initialFilter }) {
  const { state, view } = useDashboard();
  const [filter, setFilter] = useState(initialFilter);
  /* which list "See all" was pressed on, so another period or filter starts short again */
  const [opened, setOpened] = useState("");
  const list = `${from} ${filter}`;

  const lists = {
    all: view.paidBetween(from, to),
    due: [...view.toRefund, ...view.toPay],
    refunded: state.bookings.filter((booking) => booking.payment === "refunded"),
  };
  const rows = [...lists[filter]].sort((a, b) =>
    (b.paidAt || b.start) < (a.paidAt || a.start) ? -1 : 1,
  );
  const shown = opened === list ? rows : rows.slice(0, FIRST);

  return (
    <>
      <div className="head" style={{ margin: "34px 0 10px" }}>
        <h2 className="sub" style={{ margin: 0 }}>
          Payments
        </h2>
        {rows.length > 0 && (
          <button
            type="button"
            className="text"
            onClick={() => downloadCsv(`payments-${view.today}.csv`, paymentsTable(rows, view))}
          >
            Download for your accountant
          </button>
        )}
      </div>
      <Segmented full value={filter} options={FILTERS} onChange={setFilter} />
      {rows.length ? (
        <ul className="feed">
          {shown.map((booking) => (
            <PaymentRow key={booking.id} booking={booking} unpaid={filter === "due"} />
          ))}
        </ul>
      ) : (
        <p className="empty">{NOTHING[filter]}</p>
      )}
      {rows.length > shown.length && (
        <button type="button" className="text" onClick={() => setOpened(list)}>
          See all {rows.length}
        </button>
      )}
    </>
  );
}
