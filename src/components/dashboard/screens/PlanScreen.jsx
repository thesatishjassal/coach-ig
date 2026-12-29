"use client";

import { PLAN } from "@/lib/company";
import { billingOf, methodName } from "@/lib/domain/billing";
import { PlanCard } from "../billing/PlanCard";
import { ReceiptList } from "../billing/ReceiptList";
import { useDashboard } from "../DashboardProvider";
import { Chevron } from "../parts/Chevron";
import { PageHead } from "../parts/PageHead";
import { RowButton } from "../parts/RowButton";

/** What the coach pays Falcoon: their plan, how they pay, and their receipts. */
export function PlanScreen() {
  const { state, openPanel } = useDashboard();
  const { method, details } = billingOf(state.account);
  const open = (key) => () => openPanel({ kind: "billing", key });
  return (
    <div className="home plan">
      <PageHead title="Plan and billing" />
      <PlanCard />
      <h2 className="sub">How you pay</h2>
      <ul className="feed parts">
        <RowButton
          icon="payment"
          title={method ? methodName(method) : "Add a payment method"}
          sub={
            method?.kind === "card"
              ? `Expires ${method.expires}`
              : method
                ? "Tap to change"
                : "Card, Direct Debit or PayPal"
          }
          onClick={open("pay")}
          trailing={<Chevron />}
        />
        <RowButton
          icon="business"
          title="Billing details"
          sub={
            details.address
              ? `${details.name}, ${details.email}`
              : "Add the address for your receipts"
          }
          onClick={open("details")}
          trailing={<Chevron />}
        />
      </ul>
      {!PLAN.charging && (
        <p className="mute small">
          Falcoon isn’t taking payments yet, so nothing you add here is charged.
        </p>
      )}
      <h2 className="sub">Receipts</h2>
      <ReceiptList />
    </div>
  );
}
