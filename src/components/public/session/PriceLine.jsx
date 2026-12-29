"use client";

import { Price } from "../parts/Price";

export function PriceLine({ service }) {
  return (
    <p className="pr n">
      <Price service={service} />
      <span className="mute">{service.minutes} minutes</span>
    </p>
  );
}
