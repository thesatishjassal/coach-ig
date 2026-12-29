"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { nameOf, townOf, typeOf } from "../admin-view";
import { coachPath } from "./coach-path";

export function PersonLink({ coach }) {
  const town = townOf(coach);
  return (
    <Link className="person" href={coachPath(coach.id)}>
      <Avatar name={nameOf(coach)} photo={coach.photo} />
      <span>
        <b>{nameOf(coach)}</b>
        <span className="mute">
          {typeOf(coach)}
          {town && `, ${town}`}
        </span>
      </span>
    </Link>
  );
}
