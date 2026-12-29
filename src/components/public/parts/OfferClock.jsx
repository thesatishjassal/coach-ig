"use client";

import { useEffect, useState } from "react";
import { serverTime } from "@/lib/server-clock";
import { usePublicPage } from "../PublicPageProvider";

const two = (value) => String(value).padStart(2, "0");

function countdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const rest = `${two(Math.floor(total / 3600) % 24)}h ${two(Math.floor(total / 60) % 60)}m ${two(total % 60)}s`;
  return days ? `${days}d ${rest}` : rest;
}

/** The offer's countdown, to the second it really ends. Prices refresh when it does. */
export function OfferClock({ until }) {
  const { view, refresh } = usePublicPage();
  const [now, setNow] = useState(view.now);
  useEffect(() => {
    const timer = setInterval(() => {
      const current = serverTime();
      setNow(current);
      if (current < until) return;
      clearInterval(timer);
      void refresh();
    }, 1000);
    return () => clearInterval(timer);
  }, [until, refresh]);
  return (
    <b className="n" role="timer" aria-live="off">
      {countdown(until - now)}
    </b>
  );
}
