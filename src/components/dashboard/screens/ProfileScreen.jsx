"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { copyText } from "@/lib/browser";
import * as Types from "@/lib/domain/page-content";
import { useWide } from "@/lib/use-wide";
import { useDashboard } from "../DashboardProvider";
import { PageParts } from "../my-page/PageParts";
import { SessionTiles } from "../my-page/SessionTiles";
import { pageWith } from "../page-draft";
import { Preview } from "../Preview";
import { ReviewsTab } from "../my-page/ReviewsTab";

const TABS = [
  ["sessions", "Sessions"],
  ["page", "Landing page"],
  ["reviews", "Reviews"],
];

/** The coach's profile: what clients see. Tap anything to change it. */
export function ProfileScreen() {
  const { state, view, act, run, tell, openPanel } = useDashboard();
  const asked = useSearchParams().get("tab");
  const tab = TABS.some(([key]) => key === asked) ? asked : "sessions";
  const setTab = (next) => window.history.replaceState(null, "", `?tab=${next}`);
  const [size, setSize] = useState("phone");
  const wide = useWide();
  const page = Types.fill(state.page);
  const { published } = state.page;
  const rated = page.reviews.filter((review) => review.stars > 0);
  const average = rated.length
    ? rated.reduce((sum, review) => sum + review.stars, 0) / rated.length
    : 0;
  const editTop = () => openPanel({ kind: "part", key: "top" });
  const copy = () => copyText(view.absolute(view.pagePath()), tell);

  return (
    <div className="split">
      <div className="me">
        <div className="mehead">
          <button type="button" onClick={editTop} aria-label="Change your photo and name">
            <Avatar
              name={state.account.name}
              photo={state.page.photo}
              position={state.page.photoPosition}
              size="xxl"
            />
          </button>
          <div>
            <h1>{state.account.name}</h1>
            <p className="mute">
              {page.role}
              {average > 0 && `, ${average.toFixed(1)} stars`}
            </p>
            <p className="line1">{page.line}</p>
          </div>
        </div>
        <div className="mebtns">
          <button type="button" className="btn" onClick={editTop}>
            Edit profile
          </button>
          {wide ? (
            <>
              <a className="btn" href={view.pagePath()} target="_blank" rel="noopener noreferrer">
                Open page
              </a>
              <button type="button" className="btn" onClick={copy}>
                Copy link
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn" onClick={() => openPanel({ kind: "my-page" })}>
                See my page
              </button>
              <button
                type="button"
                className="btn icon"
                aria-label="Copy link to your page"
                onClick={copy}
              >
                <Icon name="link" />
              </button>
            </>
          )}
        </div>
        <label className="sw live">
          <span>
            <b>{published ? "Your page is live" : "Your page is off"}</b>
            <span className="mute">
              {published ? "Anyone with the link can book" : "Only you can see it"}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={published}
            onChange={(event) => {
              const { checked } = event.target;
              void run(async () => {
                await act("savePage", pageWith(state, { published: checked }));
                tell(checked ? "Your page is live" : "Your page is off");
              });
            }}
          />
        </label>
        <div className="tabs" role="group" aria-label="Show">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        {tab === "sessions" && <SessionTiles />}
        {tab === "page" && <PageParts onReviews={() => setTab("reviews")} />}
        {tab === "reviews" && <ReviewsTab />}
      </div>
      {wide && (
        <div className="look">
          <Segmented
            value={size}
            options={[
              ["phone", "Phone"],
              ["wide", "Computer"],
            ]}
            onChange={setSize}
          />
          <Preview size={size} />
        </div>
      )}
    </div>
  );
}
