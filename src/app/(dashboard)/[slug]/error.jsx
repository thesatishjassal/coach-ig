"use client";

/** Shown inside the dashboard when one screen breaks. The menu keeps working. */
export default function DashboardError({ retry }) {
  return (
    <div className="home">
      <div className="head">
        <h1>This screen didn’t open</h1>
      </div>
      <p className="mute">Your bookings and clients are safe. Please try again.</p>
      <p>
        <button
          type="button"
          className="btn main"
          style={{ marginTop: 18 }}
          onClick={() => retry()}
        >
          Try again
        </button>
      </p>
    </div>
  );
}
