"use client";

import { useState } from "react";
import { AccountProvider, errorText, useAccount } from "@/components/account/AccountProvider";
import { ConnectionRows, CutButton } from "@/components/account/ConnectionRows";
import { Avatar } from "@/components/ui/Avatar";
import { Switch } from "@/components/ui/Field";
import * as Auto from "@/lib/domain/automation";
import { useDashboard } from "../DashboardProvider";
import { PageHead, UrlForm, useSayOnce } from "../parts";

const labelOf = (key) => Auto.RULES.find((rule) => rule.k === key)?.label ?? key;

function whatWent({ kind, event }) {
  if (kind.startsWith("wa:")) return `WhatsApp: ${labelOf(kind.slice(3)).toLowerCase()}`;
  return kind === "make" ? `Make.com: ${event}` : labelOf(kind);
}

/** For the few who send events to their own tools. */
function OtherTools() {
  const { account, connect, disconnect, tell } = useAccount();
  const { make } = account.links;
  return (
    <details open={make.on || undefined}>
      <summary>Make.com</summary>
      {make.on ? (
        <p className="mute">
          {make.note}{" "}
          <CutButton
            text="Disconnect"
            title="Make.com"
            onCut={() => disconnect("make").catch((error) => tell(errorText(error)))}
          />
        </p>
      ) : (
        <UrlForm
          label="Webhook address"
          placeholder="https://hook.eu2.make.com/"
          button="Connect"
          said="Make.com is connected"
          onSave={(url) => connect("make", { url })}
        />
      )}
    </details>
  );
}

/** What happens by itself, in the order it happens. */
function Messages() {
  const { state, view, act, ask, run, openPanel } = useDashboard();
  const [more, setMore] = useState(false);
  const { auto } = state;
  const { links } = useAccount().account;
  const mail = links.google.on || links.mail.on;
  /* meeting links have their own screen */
  const rules = Auto.RULES.filter((rule) => rule.k !== "meet");
  const moments = [...new Set(rules.map((rule) => rule.at))];
  const log = auto.log.slice(0, more ? 200 : 6);

  return (
    <div className="home conn">
      <PageHead title="Client messages" />
      <ConnectionRows names={["mail", "whatsapp"]} />
      <h2 className="sub">What clients get</h2>
      <ol className="flow">
        {moments.map((moment) => (
          <li key={moment}>
            <h2>{moment}</h2>
            <ul className="feed parts">
              {rules
                .filter((info) => info.at === moment)
                .map((info) => {
                  const { on } = Auto.rule(auto, info.k);
                  return (
                    <li key={info.k}>
                      <button
                        type="button"
                        className="tap"
                        onClick={() => openPanel({ kind: "rule", key: info.k })}
                      >
                        <span>
                          <b>{info.label}</b>
                          <span className="mute">
                            {mail || !on ? info.sub : "Turn on email first"}
                          </span>
                        </span>
                      </button>
                      <Switch
                        checked={on}
                        aria-label={info.label}
                        onChange={(event) => {
                          const { checked } = event.target;
                          void run(() => act("saveRule", { k: info.k, on: checked }));
                        }}
                      />
                    </li>
                  );
                })}
            </ul>
          </li>
        ))}
      </ol>
      <h2 className="sub">What went out</h2>
      {log.length ? (
        <ul className="feed">
          {log.map((entry) => {
            const { name } = view.client(entry.clientId);
            const failed = entry.status === "failed";
            return (
              <li key={entry.key}>
                <button
                  type="button"
                  className="tap"
                  onClick={() => openPanel({ kind: "booking", id: entry.bookingId })}
                >
                  <Avatar name={name} />
                  <span>
                    <b>{whatWent(entry)}</b>
                    <span className="mute">
                      {name}, {view.midText(entry.at)}
                    </span>
                    {failed && <span className="badt">{entry.error}</span>}
                  </span>
                </button>
                {failed ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => run(() => ask("retry", { key: entry.key }))}
                  >
                    Try again
                  </button>
                ) : (
                  <span className={`tag ${entry.status === "sent" ? "good" : "wait"}`}>
                    {entry.status === "sent" ? "Sent" : "Sending"}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">Every email and event is listed here once it’s sent.</p>
      )}
      {auto.log.length > 6 && !more && (
        <button type="button" className="text" onClick={() => setMore(true)}>
          See more
        </button>
      )}
      <OtherTools />
    </div>
  );
}

export function MessagesScreen({ account, message }) {
  const { tell } = useDashboard();
  useSayOnce(message);
  return (
    <AccountProvider initial={account} tell={tell}>
      <Messages />
    </AccountProvider>
  );
}
