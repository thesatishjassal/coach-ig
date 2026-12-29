"use client";

import { PageFrame } from "../frame/PageFrame";
import { FloatingBar } from "../parts/FloatingBar";
import { usePublicPage } from "../PublicPageProvider";
import { useSoonest } from "../use-soonest";
import { Closing } from "./Closing";
import { Hero } from "./Hero";
import { PagePart } from "./PagePart";

/** The coach's main page: who they are, what they offer, and a button to book. */
export function LandingPage() {
  const { view, open, book } = usePublicPage();
  const soonest = useSoonest();
  return (
    <PageFrame>
      <Hero />
      <div className="long">
        {view.page.sections.map((part) => (
          <PagePart key={part} part={part} />
        ))}
      </div>
      <Closing />
      {open && (
        <FloatingBar>
          <p className="pr n">
            <span>
              {soonest ? (
                <>
                  Next free
                  <br />
                  <b>{soonest.label}</b>
                </>
              ) : (
                "One to one, online"
              )}
            </span>
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => book({ serviceId: view.services[0].id, choose: true })}
          >
            Book a session
          </button>
        </FloatingBar>
      )}
    </PageFrame>
  );
}
