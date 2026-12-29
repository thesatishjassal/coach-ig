"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Field";
import { brandOf, spaceCard, spaceExpiry } from "@/lib/card";

export function CardFields() {
  const [number, setNumber] = useState("");
  const [expires, setExpires] = useState("");
  const brand = brandOf(number);
  return (
    <>
      <div className="cardface" aria-hidden="true">
        <b>{brand === "Card" ? "Your card" : brand}</b>
        <span className="num">{number || "•••• •••• •••• ••••"}</span>
        <span className="num">{expires || "MM/YY"}</span>
      </div>
      <Field
        label="Card number"
        name="number"
        inputMode="numeric"
        autoComplete="cc-number"
        placeholder="1234 1234 1234 1234"
        value={number}
        onChange={(event) => setNumber(spaceCard(event.target.value))}
        required
      />
      <div className="pair">
        <Field
          label="Expiry date"
          name="expires"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/YY"
          value={expires}
          onChange={(event) => setExpires(spaceExpiry(event.target.value))}
          required
        />
        <Field
          label="Security code"
          name="cvc"
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={brand === "American Express" ? "4 digits" : "3 digits"}
          maxLength={4}
          required
        />
      </div>
      <p className="mute small">Visa, Mastercard and American Express.</p>
    </>
  );
}
