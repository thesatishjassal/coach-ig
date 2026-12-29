"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import * as Store from "@/lib/domain/booking";
import { AdminHead } from "../parts/AdminHead";
import { coachPath } from "../parts/coach-path";
import { useAdmin } from "../AdminProvider";

export function ActivityScreen() {
  const { state, view } = useAdmin();
  return (
    <div className="home">
      <AdminHead title="Activity" />
      {state.log.length ? (
        <ul className="feed">
          {state.log.slice(0, 100).map((entry, index) => (
            <li key={`${entry.at}-${index}`}>
              <Link className="tap" href={coachPath(entry.coachId)}>
                <Avatar name={entry.name} photo={Store.byId(state.coaches, entry.coachId)?.photo} />
                <span>
                  <b>{entry.name}</b>
                  <span className="mute">
                    {entry.what}
                    {entry.why && `. ${entry.why}`}
                  </span>
                </span>
                <span className="mute small">
                  {view.day(entry.at) === view.today ? view.time(entry.at) : view.date(entry.at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Approvals, switches and changes you make are listed here.</p>
      )}
    </div>
  );
}
