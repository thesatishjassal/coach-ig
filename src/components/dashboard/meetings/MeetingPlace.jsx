"use client";

import { useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import { ConnectButton } from "@/components/account/connections/ConnectButton";
import { CutButton } from "@/components/account/connections/CutButton";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { useDashboard } from "../DashboardProvider";
import { URL_FIELD } from "../panels/fields/text";
import { SaveForm } from "../parts/SaveForm";
import { placeOf } from "./place-of";
import { useLive } from "./use-live";

export function Row({ logo, icon, title, sub, children }) {
  return (
    <li>
      <span className="logo">
        {logo ? <Picture src={`/logos/${logo}.svg`} alt="" /> : <Icon name={icon} />}
      </span>
      <div className="t">
        <b>{title}</b>
        <span>{sub}</span>
      </div>
      <div className="act">{children}</div>
    </li>
  );
}

/** One place at a time, so these are radio buttons that look like switches. */
function Choose({ title, checked, onChoose }) {
  return (
    <label className="sw">
      <input type="radio" name="place" aria-label={title} checked={checked} onChange={onChoose} />
    </label>
  );
}

export function MeetingPlace() {
  const { act, run, tell } = useDashboard();
  const { disconnect } = useAccount();
  const state = useLive();
  const { account } = state;
  const { links } = state.auto;
  const [adding, setAdding] = useState(false);
  const place = placeOf(state);
  const linked = links.google.on || links.zoom.on;

  const chooseBrand = (by, title) =>
    run(async () => {
      await act("saveMeetBy", { by });
      await act("saveRule", { k: "meet", on: true });
      setAdding(false);
      tell(`New bookings use ${title}`);
    });
  async function chooseOwn(meetingLink) {
    await act("saveProfile", { ...account, meetingLink });
    /* with no Google or Zoom there is nothing to switch off */
    if (linked) await act("saveRule", { k: "meet", on: false });
    setAdding(false);
    tell(meetingLink ? "New bookings use your own link" : "Link removed");
  }

  const brand = (name, title, sub) => (
    <Row logo={name === "google" ? "meet" : name} title={title} sub={sub}>
      {links[name].on ? (
        <>
          <Choose
            title={title}
            checked={place === name}
            onChoose={() => chooseBrand(name, title)}
          />
          <CutButton text="Disconnect" title={title} onCut={() => disconnect(name)} />
        </>
      ) : (
        <ConnectButton name={name} />
      )}
    </Row>
  );

  return (
    <>
      <h2 className="sub">Where you meet</h2>
      <ul className="rows">
        {brand("google", "Google Meet", "A new link for every booking")}
        {brand("zoom", "Zoom", "A new link for every booking")}
        <Row
          icon="video"
          title="Your own link"
          sub={account.meetingLink.replace("https://", "") || "The same link for everyone"}
        >
          {account.meetingLink ? (
            <>
              <Choose
                title="Your own link"
                checked={place === "own"}
                onChoose={() => run(() => chooseOwn(account.meetingLink))}
              />
              <button type="button" className="link" onClick={() => setAdding(!adding)}>
                Change
              </button>
            </>
          ) : (
            <button type="button" className="btn quiet small" onClick={() => setAdding(!adding)}>
              Add link
            </button>
          )}
        </Row>
      </ul>
      {adding && (
        <SaveForm
          sticky={false}
          submit="Save link"
          onSave={(data) => chooseOwn(String(data.get("url")).trim())}
        >
          <Field
            label="Your meeting link"
            name="url"
            {...URL_FIELD}
            defaultValue={account.meetingLink}
            autoFocus
            hint="Zoom, Teams, Google Meet or any other link."
          />
        </SaveForm>
      )}
      {!place && (
        <p className="mute small">Choose one, or clients won’t get a link when they book.</p>
      )}
    </>
  );
}
