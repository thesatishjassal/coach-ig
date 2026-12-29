"use client";

import Link from "next/link";
import { addMonths } from "@/lib/periods";
import { formatDay } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

const ROUND = 2 * Math.PI * 52;

/** This month's money as a ring. It closes when they match last month. */
export function MonthRing() {
  const { slug, view } = useDashboard();
  const start = view.midnight(addMonths(view.today, 0));
  const month = view.sum(view.paidBetween(start, view.now + 1));
  const last = view.sum(view.paidBetween(view.midnight(addMonths(view.today, -1)), start));
  const share = last ? Math.min(1, month / last) : month ? 1 : 0;
  const before = formatDay(addMonths(view.today, -1), { month: "long" });
  return (
    <Link className="block ring" href={`/${slug}/business`}>
      <span className="dial">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" />
          {share > 0 && (
            <circle
              className="fill"
              cx="60"
              cy="60"
              r="52"
              strokeDasharray={`${share * ROUND} ${ROUND}`}
            />
          )}
        </svg>
        <span>
          <b className="num">{view.money(Math.round(month))}</b>
          <small>{formatDay(view.today, { month: "long" })}</small>
        </span>
      </span>
      <b>
        {!last
          ? month
            ? "Your first month of payments"
            : "Your first payment shows here"
          : month >= last
            ? `You’ve beaten ${before}`
            : `${view.money(Math.ceil(last - month))} to match ${before}`}
      </b>
    </Link>
  );
}
