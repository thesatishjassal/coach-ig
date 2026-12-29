"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { formatDay } from "@/lib/text";
import { PageFrame } from "./PageFrame";
import {
  AskOnWhatsapp,
  Cover,
  Face,
  PageLink,
  Price,
  Questions,
  Reviews,
  SessionCards,
  Steps,
  TickList,
  Video,
} from "./pieces";
import { daysOf, longDay, shortDay, usePublicPage } from "./PublicPageProvider";

/** The next free times, one tap from booking. */
function QuickTimes({ service, day, onDay }) {
  const { view, open, book } = usePublicPage();
  const free = daysOf(view, service);
  const days = Object.keys(free).sort().slice(0, 4);
  if (!open || !days.length) {
    return <p className="mute">{open ? "No free times right now." : "Bookings are paused."}</p>;
  }
  const chosen = days.includes(day) ? day : days[0];
  const all = free[chosen];
  /* up to six, spread over the day */
  const times =
    all.length <= 6
      ? all
      : [0, 1, 2, 3, 4, 5].map((i) => all[Math.round((i * (all.length - 1)) / 5)]);
  return (
    <div>
      <div className="qd n">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === chosen}
            aria-label={longDay(d)}
            onClick={() => onDay(d)}
          >
            {formatDay(d, { weekday: "short" })}
            <b>{+d.slice(8)}</b>
          </button>
        ))}
      </div>
      <div className="tm n">
        {times.map((time) => (
          <button
            key={time}
            type="button"
            onClick={() => book({ serviceId: service.id, day: chosen, time })}
          >
            {time}
          </button>
        ))}
      </div>
      <button type="button" className="lnk" onClick={() => book({ serviceId: service.id })}>
        See all dates and times
      </button>
    </div>
  );
}

function Media({ service }) {
  if (service.video) {
    return (
      <Video url={service.video} className="media" label="Play the intro video">
        <Cover service={service} />
        <i>
          <Icon name="play" />
        </i>
      </Video>
    );
  }
  if (!service.image) return null;
  return (
    <div className="media">
      <Cover service={service} />
    </div>
  );
}

function PriceLine({ service }) {
  return (
    <p className="pr n">
      <Price service={service} />
      <span className="mute">{service.minutes} minutes</span>
    </p>
  );
}

/** One session, with its own address to share. */
export function SessionPage({ service }) {
  const { view, open, money, nextFree, book } = usePublicPage();
  const [day, setDay] = useState("");
  const { page } = view;
  const own = page.reviews.filter((review) => review.serviceId === service.id);
  const others = view.services.filter((other) => other.id !== service.id).slice(0, 3);
  const where = view.where === "Video call" ? "a video call" : view.where;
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
            <Media key={service.id} service={service} />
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
              <p className="sm">UK time. Pay online after you pick.</p>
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
