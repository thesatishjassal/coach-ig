"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { nameOf } from "../admin-view";
import { coachPath } from "./coach-path";

/** One coach in a list, with something on the right. */
export function CoachRow({ coach, sub, trailing }) {
  return (
    <li>
      <Link className="tap" href={coachPath(coach.id)}>
        <Avatar name={nameOf(coach)} photo={coach.photo} />
        <span>
          <b>{nameOf(coach)}</b>
          <span className="mute">{sub}</span>
        </span>
      </Link>
      {trailing}
    </li>
  );
}
