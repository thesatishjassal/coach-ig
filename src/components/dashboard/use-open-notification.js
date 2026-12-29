"use client";

import { useDashboard } from "./DashboardProvider";

/** Opens the booking a notification is about, and marks it as read. */
export function useOpenNotification() {
  const { act, run, openPanel, dismissCards } = useDashboard();
  return (notification) => {
    dismissCards(notification.id);
    openPanel({ kind: "booking", id: notification.bookingId });
    if (!notification.read) void run(() => act("read", { id: notification.id }));
  };
}
