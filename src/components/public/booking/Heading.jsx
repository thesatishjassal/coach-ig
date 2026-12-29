"use client";

import { Icon } from "@/components/ui/Icon";

const STEP_NUMBER = { time: 1, you: 2, pay: 3, done: 3 };

export function Heading({ step, children, onClose }) {
  const number = STEP_NUMBER[step];
  return (
    <div className="bh">
      <h2 id="booking-title" tabIndex={-1}>
        {children}
      </h2>
      <button type="button" className="x" aria-label="Close" onClick={onClose}>
        <Icon name="x" />
      </button>
      <p className="way" role="img" aria-label={`Step ${number} of 3`}>
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= number ? "on" : ""} />
        ))}
      </p>
    </div>
  );
}
