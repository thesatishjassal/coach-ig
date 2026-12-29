"use client";

import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { useOpenNotification } from "../use-open-notification";
import { NotificationFace } from "../parts/NotificationFace";
import { PageHead } from "../parts/PageHead";

export function NotificationsScreen() {
  const { state, view, act, run, dismissCards } = useDashboard();
  const openNotification = useOpenNotification();
  const groups = new Map();
  for (const n of state.notifications) {
    const day = view.day(n.at);
    groups.set(day, [...(groups.get(day) ?? []), n]);
  }
  const recent = [view.today, Store.addDays(view.today, -1)];

  return (
    <div className="home">
      <PageHead title="Notifications">
        {view.unread > 0 && (
          <button
            type="button"
            className="text"
            onClick={() =>
              run(async () => {
                await act("read", { all: true });
                dismissCards();
              })
            }
          >
            Mark all as read
          </button>
        )}
      </PageHead>
      {[...groups].map(([day, list]) => (
        <section key={day}>
          <h2 className="sub">{recent.includes(day) ? view.dayName(day) : view.longDay(day)}</h2>
          <ul className="feed">
            {list.map((n) => {
              const { what, detail } = view.describe(n);
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`tap ${n.read ? "" : "new"}`}
                    onClick={() => openNotification(n)}
                  >
                    <NotificationFace notification={n} />
                    <span>
                      <b>{view.client(n.clientId).name}</b> {what}
                      <span className="mute">{detail}</span>
                    </span>
                    <span className="mute small num">{view.ago(n.at)}</span>
                    {!n.read && (
                      <span className="dot">
                        <span className="vh">Unread</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!groups.size && (
        <p className="empty">New bookings, payments, moved and cancelled sessions show up here.</p>
      )}
    </div>
  );
}
