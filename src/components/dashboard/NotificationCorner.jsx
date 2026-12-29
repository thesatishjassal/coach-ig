"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { plural } from "@/lib/text";
import { useDashboard } from "./DashboardProvider";
import { ExternalButton, NotificationFace } from "./parts";

/** Bottom right: one card at a time, never a pile. */
export function NotificationCorner({ onNotificationsScreen }) {
  const { slug, state, view, message, panel, cards, dismissCards } = useDashboard();
  const [held, setHeld] = useState(false);
  const openNotification = useOpenNotification();
  const notification = Store.byId(state.notifications, cards[0]);
  const shown = !panel && !onNotificationsScreen ? notification : undefined;
  const id = shown?.id;

  /* it goes away after 10 seconds, unless someone is reading it */
  useEffect(() => {
    if (!id || held) return;
    const timer = setTimeout(() => dismissCards(), 10_000);
    return () => clearTimeout(timer);
  }, [id, held, dismissCards]);

  const booking = shown?.type === "soon" ? Store.byId(state.bookings, shown.bookingId) : undefined;
  return (
    <div className="corner" role="status" aria-live="polite">
      {shown && (
        <section
          className="card"
          aria-label="Notification"
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <button className="tap" type="button" onClick={() => openNotification(shown)}>
            <NotificationFace notification={shown} />
            <span>
              <b>{view.client(shown.clientId).name}</b> {view.describe(shown).what}
              <span className="mute">{view.describe(shown).detail}</span>
            </span>
          </button>
          {booking && (
            <ExternalButton href={view.joinLink(booking)} className="main">
              Join
            </ExternalButton>
          )}
          <button className="x" type="button" onClick={() => dismissCards()} aria-label="Close">
            <Icon name="x" />
          </button>
          {cards.length > 1 && (
            <Link className="text" href={`/${slug}/notifications`}>
              {plural(cards.length - 1, "more notification")}
            </Link>
          )}
        </section>
      )}
      {message && <p className="said">{message}</p>}
    </div>
  );
}

/** Opens the booking a notification is about, and marks it as read. */
export function useOpenNotification() {
  const { act, run, openPanel, dismissCards } = useDashboard();
  return (notification) => {
    dismissCards(notification.id);
    openPanel({ kind: "booking", id: notification.bookingId });
    if (!notification.read) void run(() => act("read", { id: notification.id }));
  };
}
