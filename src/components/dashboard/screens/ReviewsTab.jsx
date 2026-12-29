"use client";

import { Avatar } from "@/components/ui/Avatar";
import { Switch } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import * as Types from "@/lib/domain/page-content";
import { plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { pageWith } from "../page-draft";

function StarRow({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon key={star} name="star" className={star <= Math.round(value) ? "on" : ""} />
      ))}
    </span>
  );
}

function Summary({ reviews }) {
  const rated = reviews.filter((review) => review.stars > 0);
  if (!rated.length) return null;
  const average = rated.reduce((sum, review) => sum + review.stars, 0) / rated.length;
  return (
    <div className="rating">
      <b className="big num">{average.toFixed(1)}</b>
      <span>
        <StarRow value={average} />
        <span className="mute">{plural(rated.length, "review")}</span>
      </span>
    </div>
  );
}

function ReviewCard({ review }) {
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

/** A tab of the coach's page. */
export function ReviewsTab() {
  const { state, openPanel } = useDashboard();
  const { reviews } = Types.fill(state.page);
  return (
    <>
      <Summary reviews={reviews} />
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
