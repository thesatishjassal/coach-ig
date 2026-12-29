"use client";

import { GoLiveSteps } from "../parts/GoLiveSteps";

export function BeforeLive({ coach }) {
  return (
    <section className="block wide">
      <h2>Before going live</h2>
      <GoLiveSteps coach={coach} />
    </section>
  );
}
