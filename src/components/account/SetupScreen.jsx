"use client";

import { useEffect, useRef, useState } from "react";
import { AboutStep } from "./setup/AboutStep";
import { DoneStep } from "./setup/DoneStep";
import { MeetStep } from "./setup/MeetStep";
import { PaidStep } from "./setup/PaidStep";
import { SessionStep } from "./setup/SessionStep";
import { WorkStep } from "./setup/WorkStep";

const STEPS = [WorkStep, AboutStep, SessionStep, PaidStep, MeetStep, DoneStep];

/** Five short steps, then a link to share. */
export function SetupScreen({ initialStep }) {
  const [step, setStep] = useState(initialStep);
  const box = useRef(null);
  const moved = useRef(false);
  const Step = STEPS[step];

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    box.current?.focus();
  }, [step]);
  function go(by) {
    moved.current = true;
    setStep((current) => current + by);
  }

  return (
    <div ref={box} tabIndex={-1} style={{ outline: 0 }}>
      {step < 5 && (
        <div className="steps" role="img" aria-label={`Step ${step + 1} of 5`}>
          {[0, 1, 2, 3, 4].map((index) => (
            <i key={index} className={index <= step ? "on" : undefined} />
          ))}
        </div>
      )}
      <Step key={step} onNext={() => go(1)} onBack={() => go(-1)} />
    </div>
  );
}
