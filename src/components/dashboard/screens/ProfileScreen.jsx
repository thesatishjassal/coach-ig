"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { Segmented } from "@/components/ui/Segmented";
import { copyText } from "@/lib/api";
import * as Types from "@/lib/domain/page-content";
import { formatDay, plural } from "@/lib/text";
import { useWide } from "@/lib/use-wide";
import { useDashboard } from "../DashboardProvider";
import { Chevron, RowButton } from "../parts";
import { Preview } from "../Preview";
import { pageWith } from "../page-draft";
import { ReviewsTab } from "./ReviewsTab";

function SessionTiles() {
  const { state, view, openPanel } = useDashboard();
  return (
    <div className="tiles">
      {state.services.map((service) => (
        <button
          key={service.id}
          type="button"
          className={`tile ${service.on ? "" : "off"}`}
          onClick={() => openPanel({ kind: "session", id: service.id })}
        >
          <span className="pic">
            {service.image ? (
              <Picture src={service.image} alt="" />
            ) : (
              <b className="num">
                {service.minutes}
                <small>min</small>
              </b>
            )}
            {!service.on && <i>Hidden</i>}
          </span>
          <b>{service.name}</b>
          <span className="mute num">
            {service.price ? view.money(service.price) : "Free"}, {service.minutes} min
          </span>
        </button>
      ))}
      <button type="button" className="tile add" onClick={() => openPanel({ kind: "session" })}>
        <span className="pic">
          <Icon name="plus" />
        </span>
        <b>New session</b>
      </button>
    </div>
  );
}

/** The parts of the landing page: tap one to change it, move it with the arrows, or switch it off. */
function PageParts({ onReviews }) {
  const { state, act, run, openPanel } = useDashboard();
  const page = Types.fill(state.page);
  const { sections, hidden, offer } = page;
  const about = {
    pains: ["Does this sound like you?", `${page.pains.length} lines`],
    about: ["About you", page.about || "Add a short paragraph"],
    gains: ["What we’ll work on", `${page.gains.length} points`],
    sessions: ["Your sessions", page.layout === "list" ? "As a list" : "As a grid"],
    steps: ["How it works", `${page.steps.length} steps`],
    reviews: ["Reviews", page.reviews.length ? plural(page.reviews.length, "review") : "None yet"],
    faqs: ["Questions", `${page.faqs.length} answered`],
  };
  const save = (patch) => run(() => act("savePage", pageWith(state, patch)));
  function move(index, by) {
    const next = [...sections];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    void save({ sections: next });
  }
  const row = (key, title, sub, trailing = <Chevron />) => (
    <RowButton
      key={key}
      title={title}
      sub={sub}
      onClick={() => (key === "reviews" ? onReviews() : openPanel({ kind: "part", key }))}
      trailing={trailing}
    />
  );
  const contact = [
    page.email && "Email",
    page.instagram && "Instagram",
    page.facebook && "Facebook",
    page.youtube && "YouTube",
    page.address && "Address",
  ].filter(Boolean);

  return (
    <>
      <ul className="feed parts">
        {row("top", "Top of the page", page.line)}
        {sections.map((key, index) => {
          const [title, sub] = about[key];
          const off = hidden.includes(key);
          return row(
            key,
            title,
            off ? "Hidden" : sub,
            <span className="tools">
              <button
                type="button"
                aria-label={`Move ${title} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <Icon name="up" />
              </button>
              <button
                type="button"
                aria-label={`Move ${title} down`}
                disabled={index === sections.length - 1}
                onClick={() => move(index, 1)}
              >
                <Icon name="down" />
              </button>
              <label className="sw">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={`Show ${title}`}
                  checked={!off}
                  onChange={() =>
                    save({ hidden: off ? hidden.filter((x) => x !== key) : [...hidden, key] })
                  }
                />
              </label>
            </span>,
          );
        })}
      </ul>
      <h2 className="sub">Everywhere</h2>
      <ul className="feed parts">
        {row(
          "brand",
          "Colour and logo",
          <>
            <i className="sw1" style={{ background: page.brand }} />
            {page.logo ? "Logo added" : "No logo"}
          </>,
        )}
        {row("foot", "Header and footer", contact.join(", ") || "Add your contact details")}
        {row(
          "offer",
          "Offer with a countdown",
          offer.on && offer.ends
            ? `${offer.percent}% off until ${formatDay(offer.ends, { day: "numeric", month: "short" })}`
            : "Off",
        )}
        {row("thanks", "After they book", page.thanks)}
      </ul>
    </>
  );
}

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
