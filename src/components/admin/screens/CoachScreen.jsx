"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { BarChart } from "@/components/ui/BarChart";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { formatDay, formatMoney, plural, whatsappNumber } from "@/lib/text";
import {
  AdminHead,
  ApproveButton,
  CoachTag,
  DeclineButton,
  Facts,
  FeePaidButton,
  GoLiveSteps,
  OnOffSwitch,
  PaidTag,
  PaymentTable,
  ViewPageLink,
} from "../admin-parts";
import { nameOf, townOf, typeOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { CHART_STYLE } from "./AdminHomeScreen";

function Decision({ coach }) {
  switch (coach.status) {
    case "new":
      return (
        <>
          <ApproveButton id={coach.id} />
          <DeclineButton id={coach.id} />
        </>
      );
    case "declined":
      return <ApproveButton id={coach.id}>Approve after all</ApproveButton>;
    case "live":
    case "off":
      return <OnOffSwitch coach={coach} label={<b>Page and bookings</b>} />;
    default:
      return null;
  }
}

function BeforeLive({ coach }) {
  return (
    <section className="block wide">
      <h2>Before going live</h2>
      <GoLiveSteps coach={coach} />
    </section>
  );
}

function CoachSales({ coach }) {
  const { view } = useAdmin();
  const pace = view.pace("sales", coach.id);
  const clients = view.clientsOf(coach.id);
  return (
    <section className="block wide">
      <div className="chead">
        <h2>Sales in {formatDay(view.today, { month: "long" })}</h2>
      </div>
      <p className="big num">{formatMoney(pace.now)}</p>
      <p className="mute">{pace.words}</p>
      <BarChart bars={view.bars("sales", "year", coach.id)} style={CHART_STYLE} tipTop={30} />
      <div className="facts3" style={{ paddingTop: 14 }}>
        <div>
          <b className="num">{formatMoney(view.received("sales", 0, Infinity, coach.id))}</b>
          <span className="mute">since the start</span>
        </div>
        <div>
          <b className="num">{clients.length}</b>
          <span className="mute">clients</span>
        </div>
        <div>
          <b className="num">{clients.filter((client) => client.sessions > 1).length}</b>
          <span className="mute">came back</span>
        </div>
      </div>
    </section>
  );
}

function Details({ coach }) {
  const { view, openPanel } = useAdmin();
  const started = coach.status === "live" || coach.status === "off";
  const phone = whatsappNumber(coach.phone);
  return (
    <section className="block">
      <div className="chead">
        <h2>Details</h2>
        <button
          type="button"
          className="text"
          onClick={() => openPanel({ kind: "form", id: coach.id })}
        >
          Edit
        </button>
      </div>
      <Facts
        list={[
          ["Email", coach.email && <a href={`mailto:${coach.email}`}>{coach.email}</a>],
          [
            "Phone",
            phone && (
              <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">
                {coach.phone}
              </a>
            ),
          ],
          ["Joined", view.date(coach.joined)],
          ["Live since", view.date(coach.liveAt)],
          [
            "Gets paid by",
            started && (coach.pays?.join(", ") || <span className="badt">Not connected</span>),
          ],
          ["Meets on", coach.meets],
          ["Monthly fee", coach.fee ? formatMoney(coach.fee) : "None"],
        ]}
      />
    </section>
  );
}

function Note({ coach }) {
  const { act, run, tell } = useAdmin();
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note");
    setBusy(true);
    await run(async () => {
      await act("note", { id: coach.id, note });
      tell("Note saved");
    });
    setBusy(false);
  }
  return (
    <section className="block">
      <h2>Note</h2>
      <form onSubmit={save}>
        <label className="f">
          <span className="vh">Note</span>
          <textarea
            name="note"
            maxLength={2000}
            placeholder="Only Falcoon sees this"
            defaultValue={coach.note}
          />
        </label>
        <button className="btn" disabled={busy}>
          Save note
        </button>
      </form>
    </section>
  );
}

export function CoachScreen({ id }) {
  const { state, view } = useAdmin();
  const coach = Store.byId(state.coaches, id);
  if (!coach) {
    return (
      <>
        <AdminHead title="Coach not found" />
        <Link className="text" href="/admin/coaches">
          See all coaches
        </Link>
      </>
    );
  }
  const { answers } = coach;
  const sales = view.saleRows(id);
  const fees = view.feeRows(id);
  const clients = view.clientsOf(id);
  const about = [coach.business, typeOf(coach), townOf(coach)].filter(Boolean).join(", ");

  return (
    <>
      <Link className="text back" href="/admin/coaches">
        <Icon name="left" />
        Coaches
      </Link>
      <div className="prof">
        <Avatar name={nameOf(coach)} photo={coach.photo} size="xxl" />
        <div>
          <h1>{nameOf(coach)}</h1>
          <p className="mute">{about}</p>
          <CoachTag coach={coach} />
          {coach.why && (
            <p className="mute" style={{ marginTop: 6 }}>
              {coach.why}
            </p>
          )}
        </div>
        <div className="row">
          <Decision coach={coach} />
          <ViewPageLink coach={coach} />
        </div>
      </div>
      <div className="biz">
        {answers?.offer && (
          <section className="block wide">
            <h2>What they told us</h2>
            <Facts
              list={[
                ["Sells", answers.offer],
                ["Page", answers.page],
                ["Photos and video", answers.assets],
                ["Payments", answers.payments],
                ["Web address", answers.domain],
              ]}
            />
          </section>
        )}
        {coach.status === "setup" && <BeforeLive coach={coach} />}
        {sales.length > 0 && <CoachSales coach={coach} />}
        <Details coach={coach} />
        <Note coach={coach} />
        {fees.length > 0 && (
          <section className="block wide">
            <div className="chead">
              <h2>Falcoon fees</h2>
            </div>
            <ul className="feed">
              {fees.slice(0, 4).map((fee) => (
                <li key={fee.id}>
                  <div className="tap">
                    <span>
                      <b className="num">{formatMoney(fee.amount)}</b>
                      <span className="mute">{view.date(fee.at)}</span>
                    </span>
                    <PaidTag status={fee.status} />
                  </div>
                  {fee.status === "due" && <FeePaidButton id={fee.id} />}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {clients.length > 0 && (
        <>
          <div className="chead" style={{ margin: "28px 0 8px" }}>
            <h2>Latest payments</h2>
            <Link className="text" href={`/admin/clients?coach=${id}`}>
              See {plural(clients.length, "client")}
            </Link>
          </div>
          <PaymentTable rows={sales.slice(0, 10)} />
        </>
      )}
    </>
  );
}
