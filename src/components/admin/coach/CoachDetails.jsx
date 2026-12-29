"use client";

import { formatMoney, whatsappNumber } from "@/lib/text";
import { Facts } from "../parts/Facts";
import { useAdmin } from "../AdminProvider";

export function CoachDetails({ coach }) {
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
          ["Plan", coach.plan && [coach.plan.name, coach.plan.paysBy].filter(Boolean).join(". ")],
          [
            "Cancelled",
            coach.plan?.cancelledAt && (
              <span className="badt">{view.date(coach.plan.cancelledAt)}</span>
            ),
          ],
          ["Monthly fee", coach.fee ? formatMoney(coach.fee) : "None"],
        ]}
      />
    </section>
  );
}
