"use client";

import { CONNECTIONS } from "@/lib/account";
import { useAccount } from "../AccountProvider";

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
