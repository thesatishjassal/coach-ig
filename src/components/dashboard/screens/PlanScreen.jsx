"use client";

import { Icon } from "@/components/ui/Icon";
import { PLAN } from "@/lib/company";
import { useDashboard } from "../DashboardProvider";
import { PageHead } from "../parts/PageHead";

/** What the coach pays Falcoon. Card payments aren't connected yet, so nothing here can charge anyone. */
export function PlanScreen() {
  const { state } = useDashboard();
  const live = state.status === "live";
  return (
    <div className="home plan">
      <PageHead title="Plan and billing" />
      <section className="card">
        <div className="top">
          <p>
            <b className="big">£{PLAN.price}</b> a month
          </p>
          <span className={`tag ${live ? "good" : ""}`}>{live ? "Active" : "Free for now"}</span>
        </div>
        <p className="mute">
          {live
            ? "Everything is included. We never take a share of your bookings."
            : "You start paying when your page goes live."}
        </p>
        <ul>
          {PLAN.includes.map((line) => (
            <li key={line}>
              <Icon name="tick" />
              {line}
            </li>
          ))}
        </ul>
      </section>
      <h2 className="sub">Payment method</h2>
      <p className="mute">
        No card saved. Paying by card opens soon. Until then, Falcoon will contact you about
        payment.
      </p>
      <h2 className="sub">Receipts</h2>
      <p className="mute">Your receipts from Falcoon will show here.</p>
    </div>
  );
}
