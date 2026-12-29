"use client";

import { WORK } from "@/lib/account";
import { useAccount } from "../AccountProvider";
import { PhotoBox } from "../PhotoBox";
import { Input, StepForm } from "./StepForm";

export function AboutStep({ onNext }) {
  const { account } = useAccount();
  return (
    <>
      <h1>About you</h1>
      <StepForm action="about" onNext={onNext}>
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
        <fieldset className="pick">
          <legend>What do you do?</legend>
          {WORK.map(([type, label]) => (
            <label key={type}>
              <input
                type="radio"
                name="type"
                value={type}
                defaultChecked={account.page.type === type}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </StepForm>
    </>
  );
}
