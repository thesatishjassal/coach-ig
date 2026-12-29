"use client";

import { Avatar } from "@/components/ui/Avatar";
import { Switch } from "@/components/ui/Field";
import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";
import { pageWith } from "../page-draft";
import { StarRow } from "./StarRow";

export function ReviewCard({ review }) {
  const { state, act, run, tell, openPanel } = useDashboard();
  const service = state.services.find(({ id }) => id === review.serviceId);
  const { reviews } = Types.fill(state.page);
  const show = (on) =>
    run(async () => {
      const next = reviews.map((x) => (x.id === review.id ? { ...x, hidden: !on } : x));
      await act("savePage", pageWith(state, { reviews: next }));
      tell(on ? "Showing on your page" : "Hidden from your page");
    });
  return (
    <li>
      <div className="cardtop">
        <Avatar name={review.name} />
        <span className="t">
          <b>{review.name}</b>
          <span className="mute">{service?.name || "Client"}</span>
        </span>
        {review.stars > 0 && <StarRow value={review.stars} />}
      </div>
      {review.words && <p className="words">{review.words}</p>}
      {review.video && (
        <a className="text" href={review.video} target="_blank" rel="noopener noreferrer">
          Watch video
        </a>
      )}
      <div className="cardend">
        {review.fromClient ? (
          <>
            <span className="tag good">Verified booking</span>
            <Switch
              label="Show"
              checked={!review.hidden}
              onChange={(event) => void show(event.target.checked)}
            />
          </>
        ) : (
          <>
            <span className="tag">Added by you</span>
            <button
              type="button"
              className="text"
              onClick={() => openPanel({ kind: "add-review", id: review.id })}
            >
              Edit
            </button>
          </>
        )}
      </div>
    </li>
  );
}
