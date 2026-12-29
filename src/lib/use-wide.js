"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width:1081px)";

function subscribe(onChange) {
  const media = matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** True when there's room for the page preview beside the profile. */
export const useWide = () =>
  useSyncExternalStore(
    subscribe,
    () => matchMedia(QUERY).matches,
    () => false,
  );
