"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Field";
import { spaceSortCode } from "@/lib/card";

/** A UK bank account. The Guarantee is in our own words here, with a link to the official one. */
export function DebitFields() {
  const [sort, setSort] = useState("");
  return (
    <>
      <Field label="Name on the account" name="name" autoComplete="name" maxLength={80} required />
      <div className="pair">
        <Field
          label="Sort code"
          name="sort"
          inputMode="numeric"
          placeholder="12-34-56"
          value={sort}
          onChange={(event) => setSort(spaceSortCode(event.target.value))}
          required
        />
        <Field
          label="Account number"
          name="account"
          inputMode="numeric"
          placeholder="8 digits"
          maxLength={8}
          required
        />
      </div>
      <label className="agree">
        <input type="checkbox" name="agree" />
        <span>
          I’m the account holder and the only person needed to authorise Direct Debits from it.
        </span>
      </label>
      <details className="more">
        <summary>The Direct Debit Guarantee</summary>
        <p className="mute small">
          We tell you before the amount or date changes. If a payment is taken by mistake, your bank
          refunds you in full. You can cancel at any time through your bank.{" "}
          <a
            href="https://www.directdebit.co.uk/direct-debit-explained/direct-debit-guarantee/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the full Guarantee
          </a>
        </p>
      </details>
    </>
  );
}
