"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { formatMoney } from "@/lib/text";
import { AdminHead } from "../parts/AdminHead";
import { coachPath } from "../parts/coach-path";
import { CoachTag } from "../parts/CoachTag";
import { OnOffSwitch } from "../parts/OnOffSwitch";
import { PersonLink } from "../parts/PersonLink";
import { typeOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { AddCoachButton } from "../parts/AddCoachButton";

const FILTERS = [
  ["all", "All"],
  ["waiting", "Waiting"],
  ["live", "Live"],
  ["off", "Off"],
];
const SHOWS = {
  all: ["new", "setup", "live", "off", "declined"],
  waiting: ["new", "setup"],
  live: ["live"],
  off: ["off", "declined"],
};

const matches = (coach, query) =>
  [coach.name, coach.business, coach.email, coach.place, typeOf(coach)]
    .join(" ")
    .toLowerCase()
    .includes(query);

export function CoachesScreen() {
  const { state, view, samples, setSamples, hasSamples } = useAdmin();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const query = search.trim().toLowerCase();
  const list = state.coaches
    .filter((coach) => SHOWS[filter].includes(coach.status) && matches(coach, query))
    .sort((a, b) => SHOWS.all.indexOf(a.status) - SHOWS.all.indexOf(b.status));

  return (
    <>
      <AdminHead title="Coaches">
        <AddCoachButton />
      </AdminHead>
      <div className="filters">
        <input
          type="search"
          placeholder="Search name, business or place"
          aria-label="Search coaches"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Segmented value={filter} options={FILTERS} onChange={setFilter} />
      </div>
      {list.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Coach</th>
                <th className="hide">Status</th>
                <th className="hide r">Clients</th>
                <th className="r">This month</th>
                <th className="r">On</th>
              </tr>
            </thead>
            <tbody>
              {list.map((coach) => (
                <tr
                  key={coach.id}
                  onClick={(event) => {
                    if (!event.target.closest("a,button,label")) router.push(coachPath(coach.id));
                  }}
                >
                  <td>
                    <PersonLink coach={coach} />
                  </td>
                  <td className="hide">
                    <CoachTag coach={coach} />
                  </td>
                  <td className="hide r num">{view.clientsOf(coach.id).length}</td>
                  <td className="r num">{formatMoney(view.thisMonth(coach.id))}</td>
                  <td className="r">
                    {coach.status === "live" || coach.status === "off" ? (
                      <OnOffSwitch coach={coach} />
                    ) : (
                      <Link className="btn" href={coachPath(coach.id)}>
                        {coach.status === "setup"
                          ? "Set up"
                          : coach.status === "new"
                            ? "Review"
                            : "View"}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">{query ? `Nobody matches “${search}”.` : "Nobody here right now."}</p>
      )}
      {hasSamples && (
        <button type="button" className="text" onClick={() => setSamples(!samples)}>
          {samples ? "Hide sample coaches" : "Show sample coaches"}
        </button>
      )}
    </>
  );
}
