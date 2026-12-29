"use client";

import { AskOnWhatsapp } from "../parts/AskOnWhatsapp";
import { scrollToPart } from "../parts/PageLink";
import { Questions } from "../parts/Questions";
import { Reviews } from "../parts/Reviews";
import { SessionPicker } from "../parts/SessionPicker";
import { Steps } from "../parts/Steps";
import { TickList } from "../parts/TickList";
import { usePublicPage } from "../PublicPageProvider";
import { About } from "./About";
import { Section } from "./Section";

/** One part of the long page. The coach picks which ones show, and in what order. */
export function PagePart({ part }) {
  const { view, open } = usePublicPage();
  const { page, services } = view;
  if (part === "sessions" ? !services.length : !page[part].length) return null;
  switch (part) {
    case "pains":
      return (
        <Section id="pains" className="pains">
          <div className="side2">
            <h2>Does this sound like you?</h2>
            <div>
              <ul>
                {page.pains.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
              {open && (
                <p className="turn">
                  Then you’re in the right place.{" "}
                  <button type="button" className="lnk" onClick={() => scrollToPart("sessions")}>
                    Choose a session
                  </button>
                </p>
              )}
            </div>
          </div>
        </Section>
      );
    case "about":
      return <About view={view} />;
    case "gains":
      return (
        <Section id="gains" className="band">
          <h2>What we’ll work on</h2>
          <TickList list={page.gains} />
        </Section>
      );
    case "sessions":
      return (
        <Section id="sessions">
          <h2>Choose a session</h2>
          <SessionPicker list={services} />
        </Section>
      );
    case "steps":
      return (
        <Section id="steps">
          <h2>How it works</h2>
          <Steps list={page.steps} />
        </Section>
      );
    case "reviews":
      return (
        <Section id="reviews" className="band">
          <h2>What clients say</h2>
          <Reviews list={page.reviews} />
        </Section>
      );
    case "faqs":
      return (
        <Section id="faqs">
          <div className="side2">
            <h2>Good to know</h2>
            <div>
              <Questions list={page.faqs} />
              {page.note && <p className="note">{page.note}</p>}
              <AskOnWhatsapp />
            </div>
          </div>
        </Section>
      );
  }
}
