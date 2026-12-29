"use client";

import { ConnectButton } from "@/components/account/connections/ConnectButton";
import { useDashboard } from "../DashboardProvider";
import { Row } from "./MeetingPlace";
import { MonthCard } from "./MonthCard";
import { placeOf } from "./place-of";
import { useLive } from "./use-live";

export function CalendarSync() {
  const { openPanel } = useDashboard();
  const state = useLive();
  const google = state.auto.links.google.on;
  const on = google && placeOf(state) === "google";
  return (
    <>
      <h2 className="sub">Calendar sync</h2>
      <MonthCard />
      <ul className="rows">
        <Row
          logo="google"
          title="Google Calendar"
          sub={
            on
              ? "New bookings go in your calendar"
              : google
                ? "Choose Google Meet above to turn this on"
                : "See your bookings in Google Calendar"
          }
        >
          {on ? (
            <span className="tag">On</span>
          ) : google ? (
            <span className="tag w">Off</span>
          ) : (
            <ConnectButton name="google" about="Google Calendar" />
          )}
        </Row>
        <Row
          icon="away"
          title="Busy times"
          sub="Falcoon can’t see your other plans yet. Add time off so nobody books then."
        >
          <button
            type="button"
            className="btn quiet small"
            onClick={() => openPanel({ kind: "setting", key: "off" })}
          >
            Add time off
          </button>
        </Row>
      </ul>
    </>
  );
}
