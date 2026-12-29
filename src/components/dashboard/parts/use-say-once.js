"use client";

import { useEffect } from "react";
import { useDashboard } from "../DashboardProvider";

/** What happened while connecting an account, said once. */
export function useSayOnce(message) {
  const { tell } = useDashboard();
  useEffect(() => {
    if (!message) return;
    tell(message);
    /* so reloading doesn't say it again */
    window.history.replaceState(null, "", window.location.pathname);
  }, [message, tell]);
}
