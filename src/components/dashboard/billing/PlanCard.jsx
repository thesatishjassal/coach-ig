"use client";

import { Icon } from "@/components/ui/Icon";
import { PLAN } from "@/lib/company";
import { billingOf, CYCLES } from "@/lib/domain/billing";
import { formatMoney } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";

/** The plan the coach is on, what's in it, and the way to change it. */
export function PlanCard() {
  const { state, view, openPanel } = useDashboard();
  const { cycle, cancelledAt, renews } = billingOf(state.account);
  const { price, per, name } = CYCLES[cycle];
  const live = state.status === "live";
  const status = cancelledAt ? "Cancelled" : live ? "Active" : "Free for now";
  return (
    <section className="card">
      <div className="top">
        <p>
          <b className="big">{formatMoney(price)}</b> {per}
        </p>
        <span className={`tag ${cancelledAt ? "bad" : live ? "good" : ""}`}>{status}</span>
      </div>
      <p className="mute">
        {cancelledAt
          ? `You cancelled on ${view.longDay(view.day(cancelledAt))}. Change plan to start again.`
          : !live
            ? "You start paying when your page goes live."
            : `${name} plan.${renews ? ` Next payment ${view.longDay(renews)}.` : ""} We never take a share of your bookings.`}
      </p>
      <ul>
        {PLAN.includes.map((line) => (
          <li key={line}>
            <Icon name="tick" />
            {line}
          </li>
        ))}
      </ul>
      <div className="row planbtns">
        <button
          type="button"
          className="btn main"
          onClick={() => openPanel({ kind: "billing", key: "plan" })}
        >
          Change plan
        </button>
        {!cancelledAt && (
          <button
            type="button"
            className="btn"
            onClick={() => openPanel({ kind: "billing", key: "cancel" })}
          >
            Cancel plan
          </button>
        )}
      </div>
    </section>
  );
}
