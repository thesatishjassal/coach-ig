"use client";

import * as Auto from "@/lib/domain/automation";

/** Which one makes the link for a new booking: Google Meet, Zoom, or the coach's own link. */
export function placeOf({ auto, account }) {
  const by = Auto.rule(auto, "meet").on && Auto.meetBy(auto);
  return by || (account.meetingLink ? "own" : "");
}
