"use client";

/** Small pieces used on several admin screens. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { STEPS } from "@/lib/domain/admin";
import { formatMoney, plural } from "@/lib/text";
import { nameOf, PAYMENT, STATUS, stepsLeft, townOf, typeOf } from "./admin-view";
import { useAdmin } from "./AdminProvider";

export function AdminHead({ title, children }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      <div className="row">{children}</div>
    </div>
  );
}

export function CoachTag({ coach }) {
  const [tone, label] = STATUS[coach.status];
  return <span className={`tag ${tone}`}>{label}</span>;
}

export function PaidTag({ status }) {
  const [tone, label] = PAYMENT[status];
  return <span className={`tag ${tone}`}>{label}</span>;
}

export const coachPath = (id) => `/admin/coaches/${id}`;

/** One coach in a list, with something on the right. */
export function CoachRow({ coach, sub, trailing }) {
  return (
    <li>
      <Link className="tap" href={coachPath(coach.id)}>
        <Avatar name={nameOf(coach)} photo={coach.photo} />
        <span>
          <b>{nameOf(coach)}</b>
          <span className="mute">{sub}</span>
        </span>
      </Link>
      {trailing}
    </li>
  );
}

export function PersonLink({ coach }) {
  const town = townOf(coach);
  return (
    <Link className="person" href={coachPath(coach.id)}>
      <Avatar name={nameOf(coach)} photo={coach.photo} />
      <span>
        <b>{nameOf(coach)}</b>
        <span className="mute">
          {typeOf(coach)}
          {town && `, ${town}`}
        </span>
      </span>
    </Link>
  );
}

/** Turns a coach's page and bookings on, or asks before turning them off. */
export function OnOffSwitch({ coach, label }) {
  const { act, run, openPanel } = useAdmin();
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        aria-label={label ? undefined : `${nameOf(coach)}, page and bookings`}
        checked={coach.status === "live"}
        onChange={(event) => {
          if (!event.target.checked) return openPanel({ kind: "off", id: coach.id });
          void run(async () => {
            await act("on", { id: coach.id });
            openPanel({ kind: "told", id: coach.id, what: "on" });
          });
        }}
      />
      {label}
    </label>
  );
}

export function ApproveButton({ id, quiet, children = "Approve" }) {
  const { act, run, openPanel } = useAdmin();
  return (
    <button
      type="button"
      className={quiet ? "btn" : "btn main"}
      onClick={() =>
        run(async () => {
          await act("approve", { id });
          openPanel({ kind: "told", id, what: "approve" });
        })
      }
    >
      {children}
    </button>
  );
}

export function DeclineButton({ id }) {
  const { openPanel } = useAdmin();
  return (
    <button type="button" className="btn" onClick={() => openPanel({ kind: "decline", id })}>
      Decline
    </button>
  );
}

/** Opens the coach's page. Falcoon can see it before it's open to clients. */
export function ViewPageLink({ coach }) {
  if (!coach.slug) return null;
  return (
    <a className="btn" href={`/${coach.slug}/page`} target="_blank" rel="noopener noreferrer">
      View page
    </a>
  );
}

/** The checks before a page opens, and the button that opens it. */
export function GoLiveSteps({ coach, children }) {
  const { act, run, openPanel } = useAdmin();
  const left = stepsLeft(coach).length;
  return (
    <>
      <div className="steps">
        {STEPS.map(([key, label]) => (
          <label className="sw" key={key}>
            <input
              type="checkbox"
              role="switch"
              checked={!!coach.steps?.[key]}
              onChange={(event) => {
                const { checked } = event.target;
                void run(() => act("step", { id: coach.id, k: key, on: checked }));
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="row">
        <button
          type="button"
          className="btn main"
          disabled={left > 0}
          onClick={() =>
            run(async () => {
              await act("golive", { id: coach.id });
              openPanel({ kind: "told", id: coach.id, what: "golive" });
            })
          }
        >
          Put live
        </button>
        {children}
        {left > 0 && <span className="mute small">{plural(left, "step")} left</span>}
      </div>
    </>
  );
}

export function FeePaidButton({ id }) {
  const { act, run, tell } = useAdmin();
  return (
    <button
      type="button"
      className="btn"
      onClick={() =>
        run(async () => {
          await act("feePaid", { id });
          tell("Fee marked paid");
        })
      }
    >
      Mark paid
    </button>
  );
}

/** Sales or fees. Shows the coach as well when the list isn't about one coach. */
export function PaymentTable({ rows, withCoach }) {
  const { view } = useAdmin();
  const router = useRouter();
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>{withCoach ? "Coach and client" : "Client"}</th>
            <th className="hide">For</th>
            <th className="hide">Date</th>
            <th className="r">Amount</th>
            <th className="r">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={(event) => {
                if (withCoach && !event.target.closest("a,button"))
                  router.push(coachPath(row.coachId));
              }}
            >
              <td>
                {withCoach ? (
                  <Link className="person" href={coachPath(row.coachId)}>
                    <span>
                      <b>{view.coachName(row.coachId)}</b>
                      <span className="mute">{row.client}</span>
                    </span>
                  </Link>
                ) : (
                  <div className="person">
                    <span>
                      <b>{row.client}</b>
                      <span className="mute onphone">{row.what}</span>
                    </span>
                  </div>
                )}
              </td>
              <td className="hide">{row.what}</td>
              <td className="hide">{view.date(row.at)}</td>
              <td className="r num">{formatMoney(row.amount)}</td>
              <td className="r">
                <PaidTag status={row.status} />{" "}
                {row.fee && row.status === "due" && <FeePaidButton id={row.id} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Facts({ list, style }) {
  return (
    <dl className="facts" style={style}>
      {list
        .filter(([, value]) => value !== "" && value !== undefined && value !== null)
        .map(([label, value]) => (
          <div key={label} style={{ display: "contents" }}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
