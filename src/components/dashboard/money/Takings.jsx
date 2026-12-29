"use client";

import { BarChart } from "@/components/ui/BarChart";
import { plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

/** What came in, against the same number of days before, and a bar for each day, week or month. */
export function Takings({ report, previous, bars }) {
  const { state, view } = useDashboard();
  const { money } = view;
  const diff = report.money - previous.money;
  return (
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
  );
}
