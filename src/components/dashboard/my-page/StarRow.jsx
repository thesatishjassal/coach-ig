"use client";

import { Icon } from "@/components/ui/Icon";

export function StarRow({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon key={star} name="star" className={star <= Math.round(value) ? "on" : ""} />
      ))}
    </span>
  );
}
