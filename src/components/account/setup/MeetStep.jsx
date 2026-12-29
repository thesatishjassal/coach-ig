"use client";

import { useSend } from "@/api";
import { useAccount } from "../AccountProvider";
import { ConnectionRows } from "../connections/ConnectionRows";
import { BackButton } from "./StepForm";

export function MeetStep({ onNext, onBack }) {
  const { account, save } = useAccount();
  const { send, busy, error } = useSend(save);
  const { google, zoom } = account.links;
  async function finish() {
    if (await send({ do: "finish" })) onNext();
  }
  return (
    <>
      <h1>Meet your clients</h1>
      <p className="lead">Every booking gets its own private link. Choose one.</p>
      <ConnectionRows names={["google", "zoom"]} />
      <p className="err" role="alert">
        {error}
      </p>
      <div className="next">
        <button type="button" className="btn" disabled={busy} onClick={finish}>
          {google.on || zoom.on ? "Finish" : "Finish, and do this later"}
        </button>
        <BackButton onBack={onBack} />
      </div>
    </>
  );
}
