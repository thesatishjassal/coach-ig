"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { firstName } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { PageHead } from "../parts/PageHead";

function ClientRow({ client }) {
  const { view, openPanel } = useDashboard();
  const bookings = view.sorted.filter((b) => b.clientId === client.id);
  const next = bookings.find((b) => b.status === "booked" && Store.end(b) > view.now);
  const last = bookings.filter((b) => view.status(b) === "done").at(-1);
  const contact = view.contact(client);
  return (
    <li>
      <button
        type="button"
        className="tap"
        onClick={() => openPanel({ kind: "client", id: client.id })}
      >
        <Avatar name={client.name} />
        <span>
          <b>{client.name}</b>
          <span className="mute">
            {next
              ? `Next: ${view.midText(next.start)}`
              : last
                ? `Last seen ${view.midDay(last.start)}`
                : "No sessions yet"}
          </span>
        </span>
      </button>
      {contact && (
        <a
          className="ico"
          href={contact.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Message ${firstName(client.name)}`}
        >
          <Icon name="chat" />
        </a>
      )}
    </li>
  );
}

export function ClientsScreen() {
  const { state } = useDashboard();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const list = state.clients
    .filter((c) =>
      `${c.name} ${c.email} ${c.phone.replace(/\s/g, "")} ${c.phone}`.toLowerCase().includes(query),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="home">
      <PageHead title="Clients" />
      <input
        type="search"
        placeholder="Search"
        aria-label="Search clients by name, email or phone"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {list.length ? (
        <ul className="feed">
          {list.map((client) => (
            <ClientRow key={client.id} client={client} />
          ))}
        </ul>
      ) : (
        <p className="empty">
          {query
            ? `No one matches “${search}”.`
            : "No clients yet. They’re added when they book, or when you book them in."}
        </p>
      )}
    </div>
  );
}
