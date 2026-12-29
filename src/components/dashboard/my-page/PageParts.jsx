"use client";

import { Icon } from "@/components/ui/Icon";
import * as Types from "@/lib/domain/page-content";
import { formatDay, plural } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { pageWith } from "../page-draft";
import { Chevron } from "../parts/Chevron";
import { RowButton } from "../parts/RowButton";

/** The parts of the landing page: tap one to change it, move it with the arrows, or switch it off. */
export function PageParts({ onReviews }) {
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
