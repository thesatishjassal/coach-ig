"use client";

import { AccountProvider } from "@/components/account/AccountProvider";
import { useDashboard } from "../DashboardProvider";
import { MessageFlow } from "../messages/MessageFlow";
import { useSayOnce } from "../parts/use-say-once";

export function MessagesScreen({ account, message }) {
  const { tell } = useDashboard();
  useSayOnce(message);
  return (
    <AccountProvider initial={account} tell={tell}>
      <MessageFlow />
    </AccountProvider>
  );
}
