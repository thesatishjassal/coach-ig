"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { copyText } from "@/lib/browser";
import { useDashboard } from "../DashboardProvider";
import { MessageButton } from "../parts/MessageButton";
import { placeOf } from "../meetings/place-of";
import { todayList } from "./today-list";
import { useToday } from "./use-today";

export function TodayList() {
  const { slug, state, view, act, run, tell, openPanel } = useDashboard();
  const router = useRouter();
  const [all, setAll] = useState(false);
  const every = todayList(state, view, placeOf(state));
  const today = useToday(
    slug,
    view.today,
    every.map((item) => item.key),
  );
  const waiting = every.filter((item) => !today.ticked.includes(item.key));
  const list = waiting.filter((item) => today.picked.includes(item.key));
  const total = today.picked.length;
  const done = total - list.length;
  const later = waiting.length - list.length;

  const go = {
    photo: () => openPanel({ kind: "part", key: "top" }),
    place: () => router.push(`/${slug}/meetings`),
    pay: () => router.push(`/${slug}/payments`),
    share: () => {
      void copyText(view.absolute(view.pagePath()), tell);
      today.tick("share");
    },
  };
  const show = (booking, after) => openPanel({ kind: "booking", id: booking.id, after });
  const askReview = (booking) =>
    run(async () => {
      await act("reviewLink", { id: booking.id });
      show(booking, "review");
    });

  const button = (label, onClick) => (
    <button type="button" className="btn" onClick={onClick}>
      {label}
    </button>
  );
  function action({ key, kind, booking }) {
    if (kind === "refund") return button("Refund", () => show(booking, "refund"));
    if (kind === "review") return button("Ask", () => askReview(booking));
    if (kind === "owes")
      return (
        <MessageButton
          client={view.client(booking.clientId)}
          kind="unpaid"
          booking={booking}
          label={() => "Remind"}
          fallback={button("View", () => show(booking))}
        />
      );
    return button(key === "share" ? "Copy link" : "Do it", go[key]);
  }

  return (
    <section className="block todolist">
      <div className="chead">
        <h2>To do today</h2>
        {total > 0 && (
          <span className="mute num">
            {done} of {total} done
          </span>
        )}
      </div>
      {total > 0 && (
        <div
          className="track"
          role="progressbar"
          aria-label="Done today"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <i style={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
      {!list.length && (
        <div className="alldone">
          <span>
            <Icon name="tick" />
          </span>
          <b>All done for today</b>
          <p className="mute">
            {later
              ? "The rest can wait until tomorrow."
              : "Nobody owes you money. Nothing is waiting."}
          </p>
        </div>
      )}
      {(all ? waiting : list).length > 0 && (
        <ul className="feed">
          {(all ? waiting : list).map((item) => (
            <li key={item.key}>
              <button
                type="button"
                className="tap"
                onClick={() => (item.booking ? show(item.booking) : go[item.key]())}
              >
                {item.booking ? (
                  <Avatar name={view.client(item.booking.clientId).name} />
                ) : (
                  <span className="ico">
                    <Icon name={item.icon} />
                  </span>
                )}
                <span>
                  <b>{item.title}</b>
                  <span className="mute">{item.sub}</span>
                </span>
              </button>
              {action(item)}
            </li>
          ))}
        </ul>
      )}
      {later > 0 && (
        <button type="button" className="text" onClick={() => setAll(!all)}>
          {all ? "Just today’s" : `${later} more for later`}
        </button>
      )}
    </section>
  );
}
