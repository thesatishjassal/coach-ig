"use client";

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
          <Input label="Price in £" name="price" defaultValue={service.price} inputMode="decimal" />
        </div>
      </StepForm>
    </>
  );
}
