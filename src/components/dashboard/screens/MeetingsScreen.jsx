"use client";

import Link from "next/link";
import { useState } from "react";
import { AccountProvider, errorText, useAccount } from "@/components/account/AccountProvider";
import { ConnectButton, CutButton } from "@/components/account/ConnectionRows";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import * as Auto from "@/lib/domain/automation";
import { DAYS } from "@/lib/domain/booking";
import { formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { PageHead, SaveForm, useSayOnce } from "../parts";
import { URL_FIELD } from "../panels/form-fields";

/** Which one makes the link for a new booking: Google Meet, Zoom, or the coach's own link. */
export function placeOf({ auto, account }) {
  const by = Auto.rule(auto, "meet").on && Auto.meetBy(auto);
  return by || (account.meetingLink ? "own" : "");
}

function Row({ logo, icon, title, sub, children }) {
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

/** The coach's records with the connections as they are this second. */
function useLive() {
  const { state } = useDashboard();
  const { links } = useAccount().account;
  return { ...state, auto: { ...state.auto, links } };
}

function MeetingPlace() {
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
          <CutButton
            text="Disconnect"
            title={title}
            onCut={() => disconnect(name).catch((error) => tell(errorText(error)))}
          />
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

/** This month at a glance: days with bookings, and days nobody can book. */
function MonthCard() {
  const { slug, state, view } = useDashboard();
  const { hours } = state;
  const month = view.today.slice(0, 8);
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const before = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const booked = {};
  for (const booking of view.sorted) {
    if (booking.status === "cancelled") continue;
    const day = view.day(booking.start);
    booked[day] = (booked[day] ?? 0) + 1;
  }
  const isOff = (day, index) =>
    !hours.week[DAYS[index % 7]].length ||
    hours.timeOff.some((away) => day >= away.from && day <= away.to);

  return (
    <Link className="monthcard" href={`/${slug}/calendar`}>
      <b>{formatDay(view.today, { month: "long" })}</b>
      <span className="cells">
        {Array.from({ length: before }, (_, i) => (
          <i key={`gap${i}`} className="gap" />
        ))}
        {Array.from({ length }, (_, i) => {
          const day = month + String(i + 1).padStart(2, "0");
          const count = booked[day];
          const off = !count && isOff(day, before + i);
          return (
            <i
              key={day}
              className={`${count ? "has" : off ? "off" : ""} ${day === view.today ? "now" : ""}`}
              title={count ? plural(count, "session") : off ? "Closed" : undefined}
            >
              {i + 1}
            </i>
          );
        })}
      </span>
      <span className="key">
        <i className="has" /> Booked
        <i className="off" /> Closed
      </span>
    </Link>
  );
}

function CalendarSync() {
  const { openPanel } = useDashboard();
  const state = useLive();
  const google = state.auto.links.google.on;
  const on = google && placeOf(state) === "google";
  return (
    <>
      <h2 className="sub">Calendar sync</h2>
      <MonthCard />
      <ul className="rows">
        <Row
          logo="google"
          title="Google Calendar"
          sub={
            on
              ? "New bookings go in your calendar"
              : google
                ? "Choose Google Meet above to turn this on"
                : "See your bookings in Google Calendar"
          }
        >
          {on ? (
            <span className="tag">On</span>
          ) : google ? (
            <span className="tag w">Off</span>
          ) : (
            <ConnectButton name="google" about="Google Calendar" />
          )}
        </Row>
        <Row
          icon="away"
          title="Busy times"
          sub="Falcoon can’t see your other plans yet. Add time off so nobody books then."
        >
          <button
            type="button"
            className="btn quiet small"
            onClick={() => openPanel({ kind: "setting", key: "off" })}
          >
            Add time off
          </button>
        </Row>
      </ul>
    </>
  );
}

export function MeetingsScreen({ account, message }) {
  const { tell } = useDashboard();
  useSayOnce(message);
  return (
    <AccountProvider initial={account} tell={tell}>
      <div className="home conn">
        <PageHead title="Meetings" />
        <MeetingPlace />
        <CalendarSync />
      </div>
    </AccountProvider>
  );
}
