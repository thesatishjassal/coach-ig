"use client";

import { useEffect, useState } from "react";
import { serverTime } from "@/lib/server-clock";

/** Counts down the ten minutes a picked time is kept. */
export function HoldTimer({ until, paused, onEnd }) {
  const [left, setLeft] = useState(600);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.min(600, Math.ceil((until - serverTime()) / 1000)));
      setLeft(seconds);
      if (seconds > 0) return;
      clearInterval(timer);
      onEnd();
    }, 1000);
    return () => clearInterval(timer);
  }, [until, paused, onEnd]);
  return (
    <b className="n" role="timer" aria-live="off">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </b>
  );
}
