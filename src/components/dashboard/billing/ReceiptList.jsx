"use client";

import { billingOf, CYCLES } from "@/lib/domain/billing";
import { formatDay, formatMoney } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { Chevron } from "../parts/Chevron";
import { RowButton } from "../parts/RowButton";

const long = (day) => formatDay(day, { day: "numeric", month: "long", year: "numeric" });

/** What the coach has paid Falcoon, newest first. */
export function ReceiptList() {
  const { state, openPanel } = useDashboard();
  const { receipts } = billingOf(state.account);
  const open = (no) => () => openPanel({ kind: "receipt", no });
  return (
    <ul className="feed parts">
      {receipts.map((receipt) => (
        <RowButton
          key={receipt.no}
          icon="invoice"
          title={long(receipt.at)}
          sub={`${receipt.no}, ${CYCLES[receipt.cycle].name.toLowerCase()} plan`}
          onClick={open(receipt.no)}
          trailing={
            <>
              <b className="num">{formatMoney(receipt.total)}</b>
              <Chevron />
            </>
          }
        />
      ))}
      {!receipts.length && (
        <RowButton
          icon="invoice"
          title="No receipts yet"
          sub="One shows here after each payment. See an example"
          onClick={open("example")}
          trailing={<Chevron />}
        />
      )}
    </ul>
  );
}
