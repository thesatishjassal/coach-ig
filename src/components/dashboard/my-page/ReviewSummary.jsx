"use client";

import { plural } from "@/lib/text";
import { StarRow } from "./StarRow";

export function ReviewSummary({ reviews }) {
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
