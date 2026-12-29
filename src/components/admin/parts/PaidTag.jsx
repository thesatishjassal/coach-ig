"use client";

import { PAYMENT } from "../admin-view";

export function PaidTag({ status }) {
  const [tone, label] = PAYMENT[status];
  return <span className={`tag ${tone}`}>{label}</span>;
}
