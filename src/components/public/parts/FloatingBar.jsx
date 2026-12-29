"use client";

import { useEffect, useState } from "react";

/** The small bar that follows along, but only while the big buttons are off screen. */
export function FloatingBar({ children }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const seen = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      setAway(!seen.size);
    });
    document
      .querySelectorAll(".ft-do, .close, .foot")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return (
    <div className={away ? "gone" : undefined}>
      <div className="buy float">
        <div className="w">{children}</div>
      </div>
    </div>
  );
}
