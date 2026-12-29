"use client";

import { AccountProvider } from "@/components/account/AccountProvider";
import { useDashboard } from "../DashboardProvider";
import { CalendarSync } from "../meetings/CalendarSync";
import { MeetingPlace } from "../meetings/MeetingPlace";
import { PageHead } from "../parts/PageHead";
import { useSayOnce } from "../parts/use-say-once";

export function MeetingsScreen({ account, message }) {
  const { tell } = useDashboard();
  useSayOnce(message);
  return (
    <AccountProvider initial={account} tell={tell}>
      <div className="home conn">
        <PageHead title="Meetings" />
        <MeetingPlace />
        <CalendarSync />
      </div>
    </AccountProvider>
  );
}
