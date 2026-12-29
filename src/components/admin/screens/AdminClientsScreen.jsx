"use client";

import { useState } from "react";
import { formatMoney, plural } from "@/lib/text";
import { AdminHead } from "../parts/AdminHead";
import { nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";

const PAGE = 60;

export function AdminClientsScreen({ initialCoach = "" }) {
  const { state, view, openPanel } = useAdmin();
  const [search, setSearch] = useState("");
  const [coachId, setCoachId] = useState(initialCoach);
  const [max, setMax] = useState(PAGE);
  const query = search.trim().toLowerCase();
  const list = state.clients
    .filter((client) => !coachId || client.coachId === coachId)
    .filter((client) =>
      `${client.name} ${client.email} ${client.phone}`.toLowerCase().includes(query),
    )
    .sort((a, b) => (a.last < b.last ? 1 : -1));
  const spent = list.reduce((sum, client) => sum + client.spent, 0);

  return (
    <>
      <AdminHead title="Clients" />
      <div className="filters">
        <input
          type="search"
          placeholder="Search name, email or phone"
          aria-label="Search clients"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setMax(PAGE);
          }}
        />
        <select
          aria-label="Coach"
          value={coachId}
          onChange={(event) => {
            setCoachId(event.target.value);
            setMax(PAGE);
          }}
        >
          <option value="">All coaches</option>
          {state.coaches
            .filter((coach) => view.clientsOf(coach.id).length)
            .map((coach) => (
              <option key={coach.id} value={coach.id}>
                {nameOf(coach)}
              </option>
            ))}
        </select>
      </div>
      {list.length ? (
        <>
          <p className="mute" style={{ marginBottom: 10 }}>
            {plural(list.length, "client")}, {formatMoney(spent)} paid in total
            {list.length > max && `. Showing the ${max} most recent`}
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th className="hide">Coach</th>
                  <th className="hide r">Sessions</th>
                  <th className="r">Paid</th>
                  <th className="hide r">Latest</th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, max).map((client) => (
                  <tr
                    key={`${client.coachId}|${client.email || client.name}`}
                    onClick={() => openPanel({ kind: "client", client })}
                  >
                    <td>
                      {/* the row opens it too; this makes it work from the keyboard */}
                      <button type="button" className="person">
                        <span>
                          <b>{client.name}</b>
                          <span className="mute">{client.email}</span>
                        </span>
                      </button>
                    </td>
                    <td className="hide">{view.coachName(client.coachId)}</td>
                    <td className="hide r num">{client.sessions}</td>
                    <td className="r num">{formatMoney(client.spent)}</td>
                    <td className="hide r">{view.date(client.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.length > max && (
            <button type="button" className="text" onClick={() => setMax(max + PAGE)}>
              Show more
            </button>
          )}
        </>
      ) : (
        <p className="empty">No clients to show.</p>
      )}
    </>
  );
}
