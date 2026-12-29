"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { formatMoney, plural } from "@/lib/text";
import { AdminHead } from "../parts/AdminHead";
import { CoachTag } from "../parts/CoachTag";
import { Facts } from "../parts/Facts";
import { FeePaidButton } from "../parts/FeePaidButton";
import { PaidTag } from "../parts/PaidTag";
import { PaymentTable } from "../parts/PaymentTable";
import { ViewPageLink } from "../parts/ViewPageLink";
import { nameOf, townOf, typeOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { BeforeLive } from "../coach/BeforeLive";
import { CoachDetails } from "../coach/CoachDetails";
import { CoachNote } from "../coach/CoachNote";
import { CoachSales } from "../coach/CoachSales";
import { Decision } from "../coach/Decision";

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
        <CoachDetails coach={coach} />
        <CoachNote coach={coach} />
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
