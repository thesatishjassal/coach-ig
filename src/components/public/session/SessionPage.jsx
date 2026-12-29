"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { shortDay } from "../days";
import { PageFrame } from "../frame/PageFrame";
import { AskOnWhatsapp } from "../parts/AskOnWhatsapp";
import { Face } from "../parts/Face";
import { PageLink } from "../parts/PageLink";
import { Questions } from "../parts/Questions";
import { Reviews } from "../parts/Reviews";
import { SessionCards } from "../parts/SessionCards";
import { Steps } from "../parts/Steps";
import { TickList } from "../parts/TickList";
import { usePublicPage } from "../PublicPageProvider";
import { PriceLine } from "./PriceLine";
import { QuickTimes } from "./QuickTimes";
import { SessionMedia } from "./SessionMedia";

/** One session, with its own address to share. */
export function SessionPage({ service }) {
  const { view, open, money, nextFree, book } = usePublicPage();
  const [day, setDay] = useState("");
  const { page } = view;
  const own = page.reviews.filter((review) => review.serviceId === service.id);
  const others = view.services.filter((other) => other.id !== service.id).slice(0, 3);
  const { platform } = service.tags;
  const where = ["Google Meet", "Zoom"].includes(platform) ? platform : "a video call";
  const questions = [
    { q: "Where do we meet?", a: `Online, on ${where}. You get the link when you book.` },
    ...service.faqs,
    ...page.faqs.filter((faq) => !/how do we meet/i.test(faq.q)),
  ];
  const quick = <QuickTimes service={service} day={day} onDay={setDay} />;

  return (
    <PageFrame service={service}>
      <div className="w page one-s">
        <PageLink className="back">
          <Icon name="left" />
          All sessions
        </PageLink>
        <div className="cols">
          <div className="main">
            <SessionMedia key={service.id} service={service} />
            <h1>{service.name}</h1>
            <div className="host">
              <Face />
              <p>
                <b>{view.name}</b>
                <br />
                <span className="mute">{page.role}</span>
              </p>
              {service.rating && (
                <p className="hr n">
                  <Icon name="star" className="one5" />
                  <b>{service.rating.average.toFixed(1)}</b>{" "}
                  <span className="mute">({service.rating.count})</span>
                </p>
              )}
            </div>
            <ul className="facts2">
              {[service.tags.format, service.tags.platform, service.tags.pay]
                .filter(Boolean)
                .map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
            </ul>
            {service.summary && <p className="voice">{service.summary}</p>}
            {service.detail && <p className="say">{service.detail}</p>}
            <section className="q">
              <h2>Pick a time</h2>
              {quick}
            </section>
            {service.includes.length > 0 && (
              <section>
                <h2>What you get</h2>
                <TickList list={service.includes} />
              </section>
            )}
            {page.reviews.length > 0 && (
              <section className="love">
                <h2>What clients say</h2>
                <Reviews list={own.length ? own : page.reviews} />
              </section>
            )}
            {page.sections.includes("steps") && (
              <section>
                <h2>How it works</h2>
                <Steps list={page.steps} />
              </section>
            )}
            <section>
              <h2>Good to know</h2>
              <Questions list={questions} />
              {page.note && <p className="note">{page.note}</p>}
              <AskOnWhatsapp service={service} />
            </section>
          </div>
          <aside>
            <div className="bookc">
              <PriceLine service={service} />
              {service.was > service.price && view.offer && (
                <p className="save">
                  You save {money(service.was - service.price)} until {shortDay(view.offer.ends)}
                </p>
              )}
              <h2>Next free times</h2>
              {quick}
              <p className="sm">
                UK time.
                {service.price > 0 &&
                  ` ${service.tags.pay}${service.pay === "offline" ? "" : " after you pick"}.`}
              </p>
            </div>
          </aside>
        </div>
        {others.length > 0 && (
          <section>
            <h2>Not quite right? Try one of these</h2>
            <SessionCards list={others} />
          </section>
        )}
      </div>
      <div className="buy">
        <div className="w">
          <PriceLine service={service} />
          <button
            type="button"
            className="btn"
            disabled={!nextFree(service)}
            onClick={() => book({ serviceId: service.id })}
          >
            {open ? "Book now" : "Paused"}
          </button>
        </div>
      </div>
    </PageFrame>
  );
}
