"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/text";
import { useAdmin } from "../AdminProvider";
import { coachPath } from "./coach-path";
import { FeePaidButton } from "./FeePaidButton";
import { PaidTag } from "./PaidTag";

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
