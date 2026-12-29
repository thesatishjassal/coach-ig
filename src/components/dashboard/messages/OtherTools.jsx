"use client";

import { useAccount } from "@/components/account/AccountProvider";
import { CutButton } from "@/components/account/connections/CutButton";
import { UrlForm } from "../parts/UrlForm";

/** For the few who send events to their own tools. */
export function OtherTools() {
  const { account, connect, disconnect } = useAccount();
  const { make } = account.links;
  return (
    <details open={make.on || undefined}>
      <summary>Make.com</summary>
      {make.on ? (
        <p className="mute">
          {make.note}{" "}
          <CutButton text="Disconnect" title="Make.com" onCut={() => disconnect("make")} />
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
