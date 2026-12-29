"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { BarChart } from "@/components/ui/BarChart";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import * as Auto from "@/lib/domain/automation";
import { addMonths, monthsIn, periodBars, periodRange } from "@/lib/periods";
import { downloadCsv, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { PageHead } from "../parts";

const PERIODS = [
  ["month", "This month"],
  ["quarter", "3 months"],
  ["year", "12 months"],
];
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

function percent(part, whole) {
  if (!whole) return "–";
  const share = (part / whole) * 100;
  return `${share < 10 ? Math.round(share * 10) / 10 : Math.round(share)}%`;
}

function advice({ visits, started, booked }) {
  if (visits <= 50) return "Share your page to see how visitors turn into bookings.";
  if (started < visits * 0.06) {
    return "Most visitors leave before they pick a time. Try a stronger first line, or a short intro video.";
  }
  if (booked < started * 0.5) {
    return "More than half the people who pick a time don’t finish. Check your price and how you take payment.";
  }
  return "Once people pick a time, most of them book. More visitors should mean more bookings.";
}

function Meter({ label, value, share, note }) {
  return (
    <li>
      <span>{label}</span>
      <b className="num">{value}</b>
      <i>
        <em style={{ width: `${share ? Math.max(1, share * 100) : 0}%` }} />
      </i>
      <span className="mute small">{note}</span>
    </li>
  );
}

function Fact({ value, label }) {
  return (
    <li>
      <b className="num">{value}</b>
      <span className="mute">{label}</span>
    </li>
  );
}

export function BusinessScreen({ initialFilter }) {
  const { state, view, openPanel } = useDashboard();
  const [period, setPeriod] = useState("month");
  const [filter, setFilter] = useState(initialFilter);
  const [showAll, setShowAll] = useState(false);

  const { now, today, money, midnight } = view;
  const [from, to] = periodRange(today, period);
  const start = midnight(from);
  const before = midnight(addMonths(from, -monthsIn(period)));
  const report = Auto.report(state, start, now + 1);
  const previous = Auto.report(state, before, Math.min(start, before + (now - start)));
  const diff = report.money - previous.money;
  const bars = periodBars(today, period, (a, z) =>
    view.sum(view.paidBetween(midnight(a), midnight(z))),
  );
  const best = Math.max(1, ...report.kinds.map((kind) => kind.money));
  const share = (part) => (report.visits ? part / report.visits : 0);

  const lists = {
    all: view.paidBetween(start, midnight(to)),
    due: [...view.toRefund, ...view.toPay],
    refunded: state.bookings.filter((b) => b.payment === "refunded"),
  };
  const rows = [...lists[filter]].sort((a, b) =>
    (b.paidAt || b.start) < (a.paidAt || a.start) ? -1 : 1,
  );

  function download() {
    const heading = [
      "Invoice",
      "Paid on",
      "Client",
      "Email",
      "Session",
      "Session date",
      "Payment",
      "Before tax",
      "Tax",
      "Total",
      "Credit note",
      "Refunded on",
    ];
    const lines = rows.map((b) => {
      const client = view.client(b.clientId);
      const tax = b.invoice?.tax?.amount ?? 0;
      return [
        b.invoice?.no,
        b.paidAt ? view.day(b.paidAt) : "",
        client.name,
        client.email,
        b.service,
        `${view.day(b.start)} ${view.time(b.start)}`,
        b.payment,
        (b.price - tax).toFixed(2),
        tax.toFixed(2),
        b.price.toFixed(2),
        b.credit?.no,
        b.refundedAt ? view.day(b.refundedAt) : "",
      ];
    });
    downloadCsv(`payments-${today}.csv`, [heading, ...lines]);
  }

  return (
    <>
      <PageHead title="Money">
        <Segmented
          full
          value={period}
          options={PERIODS}
          onChange={(value) => {
            setPeriod(value);
            setShowAll(false);
          }}
        />
      </PageHead>
      <div className="biz">
        <section>
          <p className="big num">{money(report.money)}</p>
          <p className="mute">
            {previous.money
              ? `${money(Math.abs(diff))} ${diff < 0 ? "less" : "more"} than the same days before`
              : plural(report.payments, "payment")}
            {report.refunds > 0 && `. ${money(report.refunds)} refunded`}
            {report.tax > 0 && `. Includes ${money(report.tax)} ${state.auto.invoice.tax}`}
          </p>
          <BarChart bars={bars} currency={state.account.currency} />
        </section>
        <section className="block">
          <h2>From visit to booking</h2>
          <ul className="fun">
            <Meter
              label="Opened your page"
              value={report.visits}
              share={share(report.visits)}
              note="visits"
            />
            <Meter
              label="Picked a time"
              value={report.started}
              share={share(report.started)}
              note={`${percent(report.started, report.visits)} of visits`}
            />
            <Meter
              label="Booked"
              value={report.booked}
              share={share(report.booked)}
              note={`${percent(report.booked, report.visits)} of visits`}
            />
          </ul>
          <p className="tipline">{advice(report)}</p>
        </section>
        <section className="block">
          <h2>What sells</h2>
          {report.kinds.length ? (
            <ul className="fun">
              {report.kinds.map((kind) => (
                <Meter
                  key={kind.name}
                  label={kind.name}
                  value={money(kind.money)}
                  share={kind.money / best}
                  note={plural(kind.n, "session")}
                />
              ))}
            </ul>
          ) : (
            <p className="empty">Nothing sold in this period yet.</p>
          )}
        </section>
        <section className="block wide">
          <h2>Your clients</h2>
          <ul className="facts3">
            <Fact
              value={report.clients}
              label={report.clients === 1 ? "paying client" : "paying clients"}
            />
            <Fact
              value={report.clients ? `${Math.round((report.again / report.clients) * 100)}%` : "–"}
              label="came back"
            />
            <Fact
              value={report.clients ? money(Math.round(report.each)) : "–"}
              label="from each client"
            />
            <Fact value={Math.round(report.hours * 10) / 10} label="hours coached" />
            <Fact value={report.missed} label={report.missed === 1 ? "no-show" : "no-shows"} />
          </ul>
        </section>
      </div>

      <div className="head" style={{ margin: "34px 0 10px" }}>
        <h2 className="sub" style={{ margin: 0 }}>
          Payments
        </h2>
        {rows.length > 0 && (
          <button type="button" className="text" onClick={download}>
            Download for your accountant
          </button>
        )}
      </div>
      <Segmented
        full
        value={filter}
        options={FILTERS}
        onChange={(value) => {
          setFilter(value);
          setShowAll(false);
        }}
      />
      {rows.length ? (
        <ul className="feed">
          {rows.slice(0, showAll ? undefined : 12).map((b) => {
            const { name } = view.client(b.clientId);
            return (
              <li key={b.id}>
                <button
                  type="button"
                  className="tap"
                  onClick={() => openPanel({ kind: "booking", id: b.id })}
                >
                  <Avatar name={name} />
                  <span>
                    <b>{name}</b>
                    <span className="mute">
                      {b.service},{" "}
                      {filter === "due" || !b.paidAt
                        ? view.dayName(view.day(b.start))
                        : `paid ${view.midDay(b.paidAt)}`}
                    </span>
                  </span>
                  <b className="num">{money(b.price)}</b>
                </button>
                {b.invoice && (
                  <button
                    type="button"
                    className="ico"
                    aria-label={`Invoice ${b.invoice.no}`}
                    onClick={() => openPanel({ kind: "invoice", id: b.id })}
                  >
                    <Icon name="invoice" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">{NOTHING[filter]}</p>
      )}
      {rows.length > 12 && !showAll && (
        <button type="button" className="text" onClick={() => setShowAll(true)}>
          See all {rows.length}
        </button>
      )}
    </>
  );
}
