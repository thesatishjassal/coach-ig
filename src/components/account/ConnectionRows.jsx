"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { CONNECTIONS } from "@/lib/account";
import { errorText, useAccount } from "./AccountProvider";

/** Asks once more before turning something off, then forgets after a moment. */
export function CutButton({ text, title, onCut }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(timer);
  }, [sure]);
  return (
    <button
      type="button"
      className="link"
      aria-label={sure ? undefined : `${text} ${title}`}
      disabled={busy}
      onClick={async () => {
        if (!sure) return setSure(true);
        setBusy(true);
        await onCut();
        setBusy(false);
        setSure(false);
      }}
    >
      {sure ? "Tap again to confirm" : text}
    </button>
  );
}

/** Off to the brand's own sign-in page. Says so when Falcoon has no keys for that brand yet. */
export function ConnectButton({ name, about }) {
  const { account, tell } = useAccount();
  const { title, tap } = CONNECTIONS[name];
  const word = tap ? "Turn on" : "Connect";
  const label = `${word} ${about ?? title}`;
  if (!account.ready[name] && !account.demo) {
    return (
      <button
        type="button"
        className="btn quiet small"
        aria-label={label}
        onClick={() => tell(`${about ?? title} can’t be connected yet. Please try again soon.`)}
      >
        {word}
      </button>
    );
  }
  /* a route that leaves this site, so not a Link */
  return (
    <a className="btn quiet small" href={`/${account.slug}/connect/${name}`} aria-label={label}>
      {word}
    </a>
  );
}

function ConnectionRow({ name }) {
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
      tell(errorText(error));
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
                onCut={() => disconnect(name).catch((error) => tell(errorText(error)))}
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

/** Each connection is a logo, a name and one button. */
export function ConnectionRows({ names }) {
  return (
    <ul className="rows">
      {names.map((name) => (
        <ConnectionRow key={name} name={name} />
      ))}
    </ul>
  );
}
