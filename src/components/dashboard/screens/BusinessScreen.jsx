"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import * as Auto from "@/lib/domain/automation";
import { addMonths, monthsIn, periodBars, periodRange } from "@/lib/periods";
import { useDashboard } from "../DashboardProvider";
import { ClientFacts } from "../money/ClientFacts";
import { PaymentList } from "../money/PaymentList";
import { Takings } from "../money/Takings";
import { VisitsToBookings } from "../money/VisitsToBookings";
import { WhatSells } from "../money/WhatSells";
import { PageHead } from "../parts/PageHead";

const PERIODS = [
  ["month", "This month"],
  ["quarter", "3 months"],
  ["year", "12 months"],
];

/** Money: how this period went, and every payment in it. */
export function BusinessScreen({ initialFilter }) {
  const { state, view } = useDashboard();
  const [period, setPeriod] = useState("month");
  const { now, today, midnight } = view;

  const [first, last] = periodRange(today, period);
  const from = midnight(first);
  const before = midnight(addMonths(first, -monthsIn(period)));
  const report = Auto.report(state, from, now + 1);
  /* the same number of days, one period earlier */
  const previous = Auto.report(state, before, Math.min(from, before + (now - from)));
  const bars = periodBars(today, period, (a, z) =>
    view.sum(view.paidBetween(midnight(a), midnight(z))),
  );

  return (
    <>
      <PageHead title="Money">
        <Segmented full value={period} options={PERIODS} onChange={setPeriod} />
      </PageHead>
      <div className="biz">
        <Takings report={report} previous={previous} bars={bars} />
        <VisitsToBookings report={report} />
        <WhatSells kinds={report.kinds} />
        <ClientFacts report={report} />
      </div>
      <PaymentList from={from} to={midnight(last)} initialFilter={initialFilter} />
    </>
  );
}
