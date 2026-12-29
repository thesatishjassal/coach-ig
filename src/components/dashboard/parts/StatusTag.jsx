"use client";

import { useDashboard } from "../DashboardProvider";

export function StatusTag({ booking }) {
  const { view } = useDashboard();
  switch (view.status(booking)) {
    case "now":
      return <span className="tag good">On now</span>;
    case "done":
      return <span className="tag">Done</span>;
    case "cancelled":
      return <span className="tag bad">Cancelled</span>;
    case "no-show":
      return <span className="tag wait">No-show</span>;
    default:
      return null;
  }
}
