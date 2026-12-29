"use client";

import { Icon } from "@/components/ui/Icon";

export function Stars({ value }) {
  return (
    <span className="st" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <span key={index}>
          <span className="o">
            <Icon name="star" />
          </span>
          <span
            className="f"
            style={{ width: `${Math.max(0, Math.min(1, value - index)) * 100}%` }}
          >
            <Icon name="star" />
          </span>
        </span>
      ))}
    </span>
  );
}
