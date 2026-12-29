"use client";

import { useAccount } from "@/components/account/AccountProvider";
import { useDashboard } from "../DashboardProvider";

/** The coach's records with the connections as they are this second. */
export function useLive() {
  const { state } = useDashboard();
  const { links } = useAccount().account;
  return { ...state, auto: { ...state.auto, links } };
}
