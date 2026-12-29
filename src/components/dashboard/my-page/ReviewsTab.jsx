"use client";

import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";
import { ReviewCard } from "./ReviewCard";
import { ReviewSummary } from "./ReviewSummary";

/** A tab of the coach's page. */
export function ReviewsTab() {
  const { state, openPanel } = useDashboard();
  const { reviews } = Types.fill(state.page);
  return (
    <>
      <ReviewSummary reviews={reviews} />
      <div className="mebtns">
        <button
          type="button"
          className="btn main"
          onClick={() => openPanel({ kind: "ask-review" })}
        >
          Ask a client
        </button>
        <button type="button" className="btn" onClick={() => openPanel({ kind: "add-review" })}>
          Add one yourself
        </button>
      </div>
      {reviews.length ? (
        <>
          <ul className="revs">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </ul>
          {reviews.some((review) => review.fromClient) && (
            <p className="mute small">
              Hiding a client’s words keeps their stars, so your rating stays honest.
            </p>
          )}
        </>
      ) : (
        <p className="empty">
          No reviews yet. Ask someone after their session, or add one a client already gave you.
        </p>
      )}
    </>
  );
}
