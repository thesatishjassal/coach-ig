"use client";

import { STATUS } from "../admin-view";

export function CoachTag({ coach }) {
  const [tone, label] = STATUS[coach.status];
  return <span className={`tag ${tone}`}>{label}</span>;
}
