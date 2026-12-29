"use client";

import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { useDashboard } from "../DashboardProvider";

/** The client's initials with a small picture of what happened. */
export function NotificationFace({ notification }) {
  const { view } = useDashboard();
  return (
    <span className="face">
      <Avatar name={view.client(notification.clientId).name} />
      <i className={`ic ${notification.type}`}>
        <Icon name={notification.type} />
      </i>
    </span>
  );
}
