"use client";

import { useAccount } from "../AccountProvider";
import { ConnectionRows } from "../connections/ConnectionRows";
import { BackButton } from "./StepForm";

export function PaidStep({ onNext, onBack }) {
  const { links } = useAccount().account;
  return (
    <>
      <h1>Get paid</h1>
      <p className="lead">Money goes straight to your own account. Press Connect and log in.</p>
      <ConnectionRows names={["stripe", "paypal"]} />
      <div className="next">
        <button type="button" className="btn" onClick={onNext}>
          {links.stripe.on || links.paypal.on ? "Next" : "Do this later"}
        </button>
        <BackButton onBack={onBack} />
      </div>
    </>
  );
}
