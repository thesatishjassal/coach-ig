"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { CONNECTIONS } from "@/lib/account";
import { messageOf } from "@/lib/domain/errors";
import { useAccount } from "../AccountProvider";
import { ConnectButton } from "./ConnectButton";
import { CutButton } from "./CutButton";

export function ConnectionRow({ name }) {
  const { account, connect, disconnect, tell } = useAccount();
  const [busy, setBusy] = useState(false);
  const { title, about, logo, long, tap } = CONNECTIONS[name];
  const link = account.links[name];
  /* connecting Google also sends the emails */
  const byGoogle = name === "mail" && !link.on && account.links.google.on;
  const on = link.on || byGoogle;
  const image = name === "mail" && !account.links.google.on ? "" : logo;
  const ready = account.ready[name];

  async function turnOn() {
    setBusy(true);
    try {
      await connect(name, { falcoon: true });
      tell(`${title} is on`);
    } catch (error) {
      tell(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <span className="logo">
        {image ? (
          <Picture className={long ? "long" : undefined} src={`/logos/${image}.svg`} alt="" />
        ) : (
          <Icon name="mail" />
        )}
      </span>
      <div className="t">
        <b>{title}</b>
        <span>{byGoogle ? "Sent from your Gmail" : (on && link.note) || about}</span>
      </div>
      <div className="act">
        {on ? (
          <>
            <span className={`tag ${link.wait ? "w" : ""}`}>
              {link.wait ? "Waiting" : tap ? "On" : "Connected"}
            </span>
            {!byGoogle && (
              <CutButton
                text={tap ? "Turn off" : "Disconnect"}
                title={title}
                onCut={() => disconnect(name)}
              />
            )}
          </>
        ) : tap && ready ? (
          <button
            type="button"
            className="btn quiet small"
            aria-label={`Turn on ${title}`}
            disabled={busy}
            onClick={turnOn}
          >
            {busy ? "One moment…" : "Turn on"}
          </button>
        ) : (
          <ConnectButton name={name} />
        )}
      </div>
    </li>
  );
}
