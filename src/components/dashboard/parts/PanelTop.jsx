"use client";

import { PanelHeader } from "@/components/ui/Panel";
import { useDashboard } from "../DashboardProvider";

/** A panel title with its close button. */
export function PanelTop({ title, sub }) {
  const { closePanel } = useDashboard();
  return <PanelHeader title={title} sub={sub} onClose={closePanel} />;
}
