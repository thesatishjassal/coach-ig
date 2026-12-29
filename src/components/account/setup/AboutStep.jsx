"use client";

import { useAccount } from "../AccountProvider";
import { PhotoBox } from "../PhotoBox";
import { Input, StepForm } from "./StepForm";

export function AboutStep({ onNext, onBack }) {
  const { account } = useAccount();
  return (
    <>
      <h1>About you</h1>
      <StepForm action="about" onNext={onNext} onBack={onBack}>
        <div className="two">
          <PhotoBox slot="me" source={account.page.photo} label="You" main />
          <div style={{ display: "grid", gap: 14 }}>
            <Input
              label="Your name"
              name="name"
              defaultValue={account.name}
              autoComplete="name"
              maxLength={80}
            />
            <Input
              label="Business name, if you have one"
              name="business"
              defaultValue={account.business}
              autoComplete="organization"
              maxLength={80}
            />
            <Input
              label="Where you work"
              name="place"
              defaultValue={account.page.place}
              placeholder="Leeds, and online"
              maxLength={80}
            />
          </div>
        </div>
      </StepForm>
    </>
  );
}
