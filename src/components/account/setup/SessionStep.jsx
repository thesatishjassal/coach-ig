"use client";

import { FORMATS } from "@/lib/domain/session-tags";
import { useAccount } from "../AccountProvider";
import { Input, StepForm } from "./StepForm";

const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 120];

export function SessionStep({ onNext, onBack }) {
  const service = useAccount().account.services[0];
  const lengths = LENGTHS.includes(service.minutes)
    ? LENGTHS
    : [...LENGTHS, service.minutes].sort((a, b) => a - b);
  return (
    <>
      <h1>Your first session</h1>
      <p className="lead">What can people book? You can add more later.</p>
      <StepForm action="session" onNext={onNext} onBack={onBack} style={{ marginTop: 22 }}>
        <Input label="Session name" name="name" defaultValue={service.name} maxLength={60} />
        <fieldset className="pick two2">
          <legend>Who is in it?</legend>
          {FORMATS.map(([key, label]) => (
            <label key={key}>
              <input
                type="radio"
                name="format"
                value={key}
                defaultChecked={service.format === key}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="pair">
          <label className="f">
            <span>How long</span>
            <select name="minutes" defaultValue={service.minutes}>
              {lengths.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Price in £, 0 if it’s free"
            name="price"
            defaultValue={service.price}
            inputMode="decimal"
          />
        </div>
      </StepForm>
    </>
  );
}
