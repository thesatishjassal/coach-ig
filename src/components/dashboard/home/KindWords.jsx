"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";

/** The newest kind words. A reason to smile, and to ask for the next one. */
export function KindWords() {
  const { slug, state } = useDashboard();
  const review = Types.fill(state.page).reviews.find((r) => r.words && !r.hidden && r.stars >= 4);
  if (!review) return null;
  return (
    <Link className="block kind" href={`/${slug}/profile?tab=reviews`}>
      <span className="stars" role="img" aria-label={`${review.stars} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon key={star} name="star" className={star <= review.stars ? "on" : ""} />
        ))}
      </span>
      <q>{review.words}</q>
      <span className="mute">{review.name}</span>
    </Link>
  );
}
