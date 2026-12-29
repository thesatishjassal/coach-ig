"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { AdminHead } from "../parts/AdminHead";
import { ApproveButton } from "../parts/ApproveButton";
import { coachPath } from "../parts/coach-path";
import { DeclineButton } from "../parts/DeclineButton";
import { Facts } from "../parts/Facts";
import { GoLiveSteps } from "../parts/GoLiveSteps";
import { ViewPageLink } from "../parts/ViewPageLink";
import { nameOf, townOf, typeOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";

function ApprovalCard({ coach, children }) {
  return (
    <li className="block">
      <div className="cardtop">
        <Link className="person" href={coachPath(coach.id)}>
          <Avatar name={nameOf(coach)} photo={coach.photo} />
          <span>
            <b>{nameOf(coach)}</b>
            <span className="mute">
              {[coach.business, typeOf(coach), townOf(coach)].filter(Boolean).join(", ")}
            </span>
          </span>
        </Link>
        {coach.finished === false && <span className="tag wait">Setup not finished</span>}
      </div>
      {children}
    </li>
  );
}

function NewCoach({ coach }) {
  const { view } = useAdmin();
  const { answers } = coach;
  return (
    <ApprovalCard coach={coach}>
      <Facts
        list={[
          ["Applied", view.date(coach.joined)],
          ["Email", coach.email && <a href={`mailto:${coach.email}`}>{coach.email}</a>],
          ["Phone", coach.phone],
          ["Session", answers?.offer],
          ["Photo", answers?.assets],
          ["Payments", answers?.payments],
        ]}
      />
      <div className="row">
        <ApproveButton id={coach.id} />
        <DeclineButton id={coach.id} />
        <ViewPageLink coach={coach} />
      </div>
    </ApprovalCard>
  );
}

/** Every decision in one place: new coaches first, then the ones getting ready to go live. */
export function ApprovalsScreen() {
  const { state, view } = useAdmin();
  const fresh = view.waiting.filter((coach) => coach.status === "new");
  const ready = view.waiting.filter((coach) => coach.status === "setup");
  const declined = state.coaches.filter((coach) => coach.status === "declined");

  return (
    <>
      <AdminHead title="Approvals" />
      <h2 className="sub">New coaches</h2>
      {fresh.length ? (
        <ul className="cards">
          {fresh.map((coach) => (
            <NewCoach key={coach.id} coach={coach} />
          ))}
        </ul>
      ) : (
        <p className="empty">Nobody is waiting. New sign-ups appear here.</p>
      )}

      {ready.length > 0 && (
        <>
          <h2 className="sub">Approved, not live yet</h2>
          <ul className="cards">
            {ready.map((coach) => (
              <ApprovalCard key={coach.id} coach={coach}>
                <GoLiveSteps coach={coach}>
                  <ViewPageLink coach={coach} />
                </GoLiveSteps>
              </ApprovalCard>
            ))}
          </ul>
        </>
      )}

      {declined.length > 0 && (
        <>
          <h2 className="sub">Declined</h2>
          <ul className="cards">
            {declined.map((coach) => (
              <ApprovalCard key={coach.id} coach={coach}>
                {coach.why && <p className="mute why">{coach.why}</p>}
                <ApproveButton id={coach.id} quiet>
                  Approve after all
                </ApproveButton>
              </ApprovalCard>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
