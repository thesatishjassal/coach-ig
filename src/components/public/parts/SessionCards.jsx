"use client";

import { usePublicPage } from "../PublicPageProvider";
import { Cover } from "./Cover";
import { PageLink } from "./PageLink";
import { Price } from "./Price";

/** Session cards, used on the main page and under each session. The card opens the details; Book goes straight to the times. */
export function SessionCards({ list }) {
  const { view, open, book } = usePublicPage();
  return (
    <div className={`ss ${view.page.layout === "list" ? "list" : "grid"}`}>
      {list.map((service) => (
        <article key={service.id} className="s">
          <span className="cv">
            <Cover service={service} />
          </span>
          <div className="in">
            <h3>
              <PageLink service={service} className="t">
                {service.name}
              </PageLink>
            </h3>
            {service.summary && <p className="d">{service.summary}</p>}
            {service.tags && (
              <p className="tagl">{[service.tags.format, service.tags.platform].join(" · ")}</p>
            )}
            <div className="pf n">
              <p>
                <Price service={service} />
                <span className="mute">{service.minutes} min</span>
              </p>
              {open && (
                <button
                  type="button"
                  className="btn"
                  aria-label={`Book ${service.name}`}
                  onClick={() => book({ serviceId: service.id })}
                >
                  Book
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
