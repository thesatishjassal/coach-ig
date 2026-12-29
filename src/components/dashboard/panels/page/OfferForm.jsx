"use client";

import { Field, Switch } from "@/components/ui/Field";

export function OfferForm({ values, set }) {
  const { offer } = values;
  const change = (patch) => set({ offer: { ...offer, ...patch } });
  return (
    <>
      <Switch
        label="Run an offer"
        checked={offer.on}
        onChange={(event) => change({ on: event.target.checked })}
      />
      <div className="pair">
        <Field
          label="Discount (%)"
          type="number"
          min={1}
          max={90}
          value={offer.percent || ""}
          onChange={(event) => change({ percent: +event.target.value })}
        />
        <Field
          label="Last day"
          type="date"
          value={offer.ends}
          onChange={(event) => change({ ends: event.target.value })}
        />
      </div>
      <p className="mute small" style={{ marginBottom: 16 }}>
        Your normal price comes back by itself. Don’t restart the same offer again and again: UK law
        bans countdowns that aren’t real.
      </p>
      <details className="more">
        <summary>Using payment links?</summary>
        <Field
          label="Stripe discount code"
          maxLength={40}
          value={offer.code}
          onChange={(event) => change({ code: event.target.value })}
          hint="Make the same discount in Stripe so the price matches there."
        />
      </details>
    </>
  );
}
