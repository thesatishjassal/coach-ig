"use client";

import Link from "next/link";
import { copyText } from "@/lib/browser";
import { useAccount } from "../AccountProvider";

export function DoneStep() {
  const { account, tell } = useAccount();
  const live = account.status === "live";
  return (
    <>
      <h1>{live ? "Your page is live" : "You’re all set"}</h1>
      <p className="lead">
        {live
          ? "Share this link with clients, or put it in your Instagram bio."
          : "Falcoon will check your page and switch it on. This will be your link:"}
      </p>
      <p className="share">
        <span>{account.address.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          className="btn quiet small"
          onClick={() => copyText(account.address, tell)}
        >
          Copy
        </button>
      </p>
      <div className="next">
        <Link className="btn" href={`/${account.slug}`}>
          Go to my dashboard
        </Link>
        <Link className="btn quiet" href={`/${account.slug}/page`}>
          See my page
        </Link>
      </div>
    </>
  );
}
