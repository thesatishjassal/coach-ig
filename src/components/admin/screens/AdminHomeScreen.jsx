"use client";

import Link from "next/link";
import { useState } from "react";
import { BarChart } from "@/components/ui/BarChart";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import * as Store from "@/lib/domain/booking";
import { formatDay, formatMoney } from "@/lib/text";
import { AdminHead, coachPath, CoachRow } from "../admin-parts";
import { MONEY_KINDS, nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";

export const CHART_STYLE = { boxShadow: "none", padding: "34px 0 0", margin: "12px 0 4px" };

export function AddCoachButton() {
  const { openPanel } = useAdmin();
  return (
    <button type="button" className="btn main" onClick={() => openPanel({ kind: "form" })}>
      <Icon name="plus" />
      Add a coach
    </button>
  );
}

export function AdminHomeScreen() {
  const { state, view } = useAdmin();
  const [money, setMoney] = useState("sales");
  const pace = view.pace(money);
  const needsLook = view.needsLook().slice(0, 6);
  const top = state.coaches
    .map((coach) => ({ coach, total: view.thisMonth(coach.id) }))
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return (
    <>
      <AdminHead title={formatDay(view.today, { weekday: "long", day: "numeric", month: "long" })}>
        <AddCoachButton />
      </AdminHead>
      {view.waiting.length > 0 && (
        <Link className="todo" href="/admin/approvals">
          <Icon name="check" />
          <b>
            {view.waiting.length} {view.waiting.length === 1 ? "coach" : "coaches"} waiting for you
          </b>
          <span>Open approvals</span>
        </Link>
      )}
      <div className="biz">
        <section className="block wide">
          <div className="chead">
            <h2>{formatDay(view.today, { month: "long" })} so far</h2>
            <Segmented value={money} options={MONEY_KINDS} onChange={setMoney} />
          </div>
          <p className="big num">{formatMoney(pace.now)}</p>
          <p className="mute">{pace.words}</p>
          <BarChart bars={view.bars(money, "year")} style={CHART_STYLE} tipTop={30} />
        </section>
        <section className="block">
          <h2>Needs a look</h2>
          {needsLook.length ? (
            <ul className="feed">
              {needsLook.map(({ coachId, what, detail }) => {
                const coach = Store.byId(state.coaches, coachId);
                return (
                  coach && (
                    <CoachRow key={coachId + what} coach={coach} sub={`${what}. ${detail}`} />
                  )
                );
              })}
            </ul>
          ) : (
            <p className="empty">Every live coach can take bookings and payments.</p>
          )}
        </section>
        <section className="block">
          <h2>Top coaches this month</h2>
          {top.length ? (
            <ul className="rank">
              {top.map(({ coach, total }) => (
                <li key={coach.id}>
                  <Link href={coachPath(coach.id)}>
                    <span>
                      <b>{nameOf(coach)}</b>
                      <b className="num">{formatMoney(total)}</b>
                    </span>
                    <i>
                      <em style={{ width: `${(total / top[0].total) * 100}%` }} />
                    </i>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No sales yet this month.</p>
          )}
          <div className="facts3" style={{ marginTop: 14 }}>
            <div>
              <b className="num">
                {state.coaches.filter((coach) => coach.status === "live").length}
              </b>
              <span className="mute">live coaches</span>
            </div>
            <div>
              <b className="num">{state.clients.length}</b>
              <span className="mute">clients</span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
