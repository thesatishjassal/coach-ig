"use client";

import { PanelTop } from "../../parts/PanelTop";
import { CancelForm } from "./CancelForm";
import { DetailsForm } from "./DetailsForm";
import { PayForm } from "./PayForm";
import { PlanForm } from "./PlanForm";

const PARTS = {
  plan: ["Change plan", PlanForm],
  pay: ["How you pay", PayForm],
  details: ["Billing details", DetailsForm],
  cancel: ["Cancel your plan", CancelForm],
};

export function BillingPanel({ part }) {
  const [title, Form] = PARTS[part];
  return (
    <>
      <PanelTop title={title} />
      <Form />
    </>
  );
}
