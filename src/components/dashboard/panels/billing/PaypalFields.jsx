"use client";

import { Field } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";

export function PaypalFields() {
  const { account } = useDashboard().state;
  return (
    <Field
      label="PayPal email"
      name="email"
      type="email"
      defaultValue={account.email}
      maxLength={120}
      required
      hint="PayPal will ask you to approve the payments. We never see your PayPal password."
    />
  );
}
