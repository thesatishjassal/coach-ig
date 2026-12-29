"use client";

import Link from "next/link";
import { useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { firstName, plural } from "@/lib/text";
import { PageFrame } from "./PageFrame";
import {
  AskOnWhatsapp,
  Face,
  FloatingBar,
  Questions,
  Reviews,
  scrollToPart,
  SessionCards,
  Stars,
  Steps,
  TickList,
} from "./pieces";
import { longDay, usePublicPage, useSoonest } from "./PublicPageProvider";

const PAUSED = (
  <p>
    <b>Bookings are paused.</b> Please check back soon.
  </p>
);

function Hero() {
  const { slug, view, open, money, book } = usePublicPage();
  const soonest = useSoonest();
  const { page, rating } = view;
  /* a photo link can stop working: then it's just the words */
  const [broken, setBroken] = useState("");
  const photo = page.photo !== broken ? page.photo : "";
  const invite = !page.photo && view.mine;
  /* their story has its own section further down; without it, it goes here */
  const story = page.sections.includes("about") ? "" : page.about;
  const prices = view.services.map((service) => service.price);
  const from = money(Math.min(...prices));
  const price = new Set(prices).size > 1 ? `from ${from}` : from;

  return (
    <section
      id="hero"
      className={`ft ${photo || invite ? "" : "solo"}`}
      style={{ "--ft": "var(--deep)" }}
    >
      <div>
        <div className="ft-who">
          {photo && <Picture className="ft-dot" src={photo} alt="" />}
          <div>
            <h1>{view.name}</h1>
            <span>{page.role}</span>
          </div>
        </div>
        <p className="ft-hook">{page.line}</p>
        {story && <p className="ft-about">{story}</p>}
        {open && <p className="ft-about n">One to one, online. Sessions {price}.</p>}
        <div className="ft-do">
          {open ? (
            <>
              <button
                type="button"
                className="ft-main"
                onClick={() => book({ serviceId: view.services[0].id, choose: true })}
              >
                Book a session
              </button>
              {soonest && (
                <button type="button" className="ft-free" onClick={soonest.pick}>
                  <i>Next free</i>
                  {soonest.label}
                </button>
              )}
            </>
          ) : (
            PAUSED
          )}
        </div>
        {open && <p className="ft-easy">Takes about a minute. No account needed.</p>}
        {(rating || page.experience || page.place) && (
          <div className="ft-facts">
            {rating && (
              <p className="stats n">
                <Stars value={rating.average} />
                <b>{rating.average.toFixed(1)}</b>
                <span className="vh">out of 5</span> from {plural(rating.count, "review")}
              </p>
            )}
            {page.experience && <span>{page.experience}</span>}
            {page.place && <span>{page.place}</span>}
          </div>
        )}
      </div>
      {photo && (
        <Picture className="ft-pic" src={photo} alt={view.name} onError={() => setBroken(photo)} />
      )}
      {invite && (
        <Link className="ft-pic ft-add" href={`/${slug}/profile`} target="_top">
          Add your photo
          <small>Only you can see this box</small>
        </Link>
      )}
    </section>
  );
}

function Section({ id, className, children }) {
  return (
    <section id={id} className={className}>
      <div className="w">{children}</div>
    </section>
  );
}

function About({ view }) {
  const { page } = view;
  const facts = [page.experience, page.place, page.languages && `Speaks ${page.languages}`].filter(
    Boolean,
  );
  return (
    <Section id="about" className="me">
      <div className="mebox">
        <Face />
        <div>
          <h2>Hi, I’m {firstName(view.name)}</h2>
          <p className="bio">{page.about}</p>
          {facts.length > 0 && (
            <ul className="facts2">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Section>
  );
}

/** One part of the long page. The coach picks which ones show, and in what order. */
function PagePart({ part }) {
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
          <SessionCards list={services} />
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

function Closing() {
  const { view, open, book } = usePublicPage();
  const soonest = useSoonest();
  return (
    <section id="close" className="close">
      <div className="w">
        <h2 className="voice">Ready to talk to {firstName(view.name)}?</h2>
        {open && view.offer && (
          <p className="ofr">
            {view.offer.percent}% off every session until {longDay(view.offer.ends)}
          </p>
        )}
        <div className="act">
          {open ? (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => book({ serviceId: view.services[0].id, choose: true })}
              >
                Book a session
              </button>
              {soonest && (
                <button type="button" className="nf" onClick={soonest.pick}>
                  Next free
                  <br />
                  <b>{soonest.label}</b>
                </button>
              )}
            </>
          ) : (
            PAUSED
          )}
        </div>
      </div>
    </section>
  );
}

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
