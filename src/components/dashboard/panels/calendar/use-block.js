"use client";

import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../../DashboardProvider";

export function useBlock() {
  const { view, act, tell, closePanel } = useDashboard();
  return async (day, time, data) => {
    const start = Store.toTs(day, time, view.tz);
    await act("block", { start, end: start + Number(data.get("length")) * Store.MIN });
    closePanel();
    tell("Time blocked");
  };
}
