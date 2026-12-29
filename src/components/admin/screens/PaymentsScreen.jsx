"use client";

import { useState } from "react";
import { BarChart } from "@/components/ui/BarChart";
import { Segmented } from "@/components/ui/Segmented";
import { periodRange } from "@/lib/periods";
import { downloadCsv, formatMoney } from "@/lib/text";
import { AdminHead } from "../parts/AdminHead";
import { PaymentTable } from "../parts/PaymentTable";
import { MONEY_KINDS, PAYMENT } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { CHART_STYLE } from "../parts/chart-style";

const PAGE = 60;
const PERIODS = [
  ["month", "Month"],
  ["quarter", "3 months"],
  ["year", "12 months"],
];

const isOpen = (row) => row.status === "unpaid" || row.status === "due";
const total = (rows) => rows.reduce((sum, row) => sum + row.amount, 0);

export function PaymentsScreen() {
  const { view } = useAdmin();
  const [kind, setKind] = useState("sales");
  const [period, setPeriod] = useState("year");
  const [filter, setFilter] = useState("all");
  const [max, setMax] = useState(PAGE);
  const fees = kind === "fees";

  const [from, to] = periodRange(view.today, period).map(view.midnight);
  const all = view.inPeriod(view.rowsOf(kind), period);
  const rows = all.filter(
    (row) => filter === "all" || (filter === "open" ? isOpen(row) : row.status === filter),
  );
  const filters = [
    ["all", "All"],
    ["paid", "Paid"],
    ["open", fees ? "Due" : "Not paid"],
  ];
  if (!fees) filters.push(["refunded", "Refunded"]);

  function download() {
    downloadCsv(`${fees ? "falcoon-fees" : "coach-sales"}-${view.today}.csv`, [
      ["Date", "Coach", "Client", "For", "Amount", "Status"],
      ...rows.map((row) => [
        view.day(row.at),
        view.coachName(row.coachId),
        row.client,
        row.what,
        row.amount.toFixed(2),
        PAYMENT[row.status][1],
      ]),
    ]);
  }

  return (
    <>
      <AdminHead title="Payments">
        <button type="button" className="btn" onClick={download}>
          Download list
        </button>
      </AdminHead>
      <div className="filters">
        <Segmented
          value={kind}
          options={MONEY_KINDS}
          onChange={(next) => {
            setKind(next);
            setFilter("all");
            setMax(PAGE);
          }}
        />
        <Segmented
          value={period}
          options={PERIODS}
          onChange={(next) => {
            setPeriod(next);
            setMax(PAGE);
          }}
        />
      </div>
      <section className="block" style={{ marginBottom: 20 }}>
        <p className="mute">{fees ? "Fees paid to Falcoon" : "Paid to coaches by their clients"}</p>
        <p className="big num">{formatMoney(view.received(kind, from, to))}</p>
        <BarChart
          bars={view.bars(kind, period)}
          sparse={period !== "year"}
          style={CHART_STYLE}
          tipTop={30}
        />
        <div className="facts3" style={{ paddingTop: 14 }}>
          <div>
            <b className="num">{all.filter((row) => row.status === "paid").length}</b>
            <span className="mute">payments</span>
          </div>
          <div>
            <b className="num">{formatMoney(total(all.filter(isOpen)))}</b>
            <span className="mute">{fees ? "due" : "not paid yet"}</span>
          </div>
          {!fees && (
            <div>
              <b className="num">
                {formatMoney(total(all.filter((row) => row.status === "refunded")))}
              </b>
              <span className="mute">refunded</span>
            </div>
          )}
        </div>
      </section>
      <div className="filters">
        <Segmented
          value={filter}
          options={filters}
          onChange={(next) => {
            setFilter(next);
            setMax(PAGE);
          }}
        />
      </div>
      {rows.length ? (
        <PaymentTable rows={rows.slice(0, max)} withCoach />
      ) : (
        <p className="empty">No payments to show.</p>
      )}
      {rows.length > max && (
        <button type="button" className="text" onClick={() => setMax(max + PAGE)}>
          Show more
        </button>
      )}
      {fees && (
        <p className="mute small" style={{ marginTop: 12 }}>
          A fee is added each month for every live coach. Nothing is charged automatically, so mark
          it paid when the money arrives.
        </p>
      )}
    </>
  );
}
