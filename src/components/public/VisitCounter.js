"use client";

import { useEffect } from "react";

const counted = new Set();

/** Counts one visit each time the page is opened, not for each session looked at. */
export function VisitCounter({ slug }) {
  useEffect(() => {
    if (counted.has(slug)) return;
    counted.add(slug);
    fetch(`/${slug}/api/stat`, { method: "POST" }).catch(() => {});
  }, [slug]);
  return null;
}
