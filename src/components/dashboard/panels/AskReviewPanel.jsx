"use client";

import { Avatar } from "@/components/ui/Avatar";
import { useDashboard } from "../DashboardProvider";
import { PanelTop } from "../parts/PanelTop";

export function AskReviewPanel() {
  const { view, act, run, openPanel } = useDashboard();
  const list = view.sorted
    .filter((b) => view.status(b) === "done" && !b.reviewed)
    .reverse()
    .slice(0, 12);
  return (
    <>
      <PanelTop title="Ask for a review" />
      {list.length ? (
        <ul className="feed">
          {list.map((booking) => {
            const { name } = view.client(booking.clientId);
            return (
              <li key={booking.id}>
                <button
                  type="button"
                  className="tap"
                  onClick={() =>
                    run(async () => {
                      await act("reviewLink", { id: booking.id });
                      openPanel({ kind: "booking", id: booking.id, after: "review" });
                    })
                  }
                >
                  <Avatar name={name} />
                  <span>
                    <b>{name}</b>
                    <span className="mute">
                      {booking.service}, {view.midText(booking.start)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">When a session is finished, you can ask for a review here.</p>
      )}
    </>
  );
}
