"use client";

/** Small pieces used around the public page. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { serverTime } from "@/lib/server-clock";
import { initials, whatsappLink } from "@/lib/text";
import { usePublicPage } from "./PublicPageProvider";

/** Links between the coach's pages. Every session has its own address to share. */
export function PageLink({ service, part, className, label, onGo, children }) {
  const { slug, goTo } = usePublicPage();
  const href = `/${slug}/page${service ? `/${service.slug}` : ""}${part ? `#${part}` : ""}`;
  return (
    <Link
      href={href}
      className={className}
      aria-label={label}
      onClick={(event) => {
        if (goTo) {
          event.preventDefault();
          goTo(service?.id ?? "");
          if (part) requestAnimationFrame(() => scrollToPart(part));
        }
        onGo?.();
      }}
    >
      {children}
    </Link>
  );
}

export function scrollToPart(part) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(part)
    ?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}

export function Stars({ value }) {
  return (
    <span className="st" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <span key={index}>
          <span className="o">
            <Icon name="star" />
          </span>
          <span
            className="f"
            style={{ width: `${Math.max(0, Math.min(1, value - index)) * 100}%` }}
          >
            <Icon name="star" />
          </span>
        </span>
      ))}
    </span>
  );
}

export function Price({ service }) {
  const { money } = usePublicPage();
  return (
    <span className="p">
      {money(service.price)}
      {service.was > service.price && (
        <s aria-label={`Usually ${money(service.was)}`}>{money(service.was)}</s>
      )}
    </span>
  );
}

export function Questions({ list }) {
  return (
    <div className="qs">
      {list.map((faq, index) => (
        <details key={index}>
          <summary>{faq.q}</summary>
          <p>{faq.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Steps({ list }) {
  return (
    <ol className="how">
      {list.map((step, index) => (
        <li key={index}>
          <h3>{step.q}</h3>
          <p>{step.a}</p>
        </li>
      ))}
    </ol>
  );
}

export function TickList({ list }) {
  return (
    <ul className="inc">
      {list.map((line, index) => (
        <li key={index}>
          <Icon name="tick" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

/** The coach's photo, or their initials. */
export function Face() {
  const { view } = usePublicPage();
  const { photo, photoPosition } = view.page;
  return (
    <span className="ava">
      {photo ? (
        <Picture src={photo} alt="" style={{ objectPosition: `${photoPosition} 20%` }} />
      ) : (
        initials(view.name)
      )}
    </span>
  );
}

export function Cover({ service }) {
  if (service.image) return <Picture src={service.image} alt="" loading="lazy" />;
  return (
    <span className="blank">
      <b>{service.minutes}</b>minutes
    </span>
  );
}

export function AskOnWhatsapp({ service }) {
  const { view } = usePublicPage();
  if (!view.whatsapp) return null;
  const name = view.name.split(" ")[0];
  const about = service ? ` about the ${service.name.toLowerCase()}` : "";
  return (
    <p className="ask">
      Not sure yet?{" "}
      <a
        href={whatsappLink(view.whatsapp, `Hi ${name}, I have a question${about}.`)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Ask {name} on WhatsApp
      </a>
    </p>
  );
}

const two = (value) => String(value).padStart(2, "0");

function countdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const rest = `${two(Math.floor(total / 3600) % 24)}h ${two(Math.floor(total / 60) % 60)}m ${two(total % 60)}s`;
  return days ? `${days}d ${rest}` : rest;
}

/** The offer's countdown, to the second it really ends. Prices refresh when it does. */
export function OfferClock({ until }) {
  const { view, preview } = usePublicPage();
  const router = useRouter();
  const [now, setNow] = useState(view.now);
  useEffect(() => {
    const timer = setInterval(() => {
      const current = serverTime();
      setNow(current);
      if (current < until) return;
      clearInterval(timer);
      if (!preview) router.refresh();
    }, 1000);
    return () => clearInterval(timer);
  }, [until, preview, router]);
  return (
    <b className="n" role="timer" aria-live="off">
      {countdown(until - now)}
    </b>
  );
}

/** A player for the kinds of link coaches use. Null when it has to open on its own site. */
function playerFor(url) {
  const youtube =
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{6,})/.exec(url);
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
  const embed = youtube
    ? `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1`
    : vimeo
      ? `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`
      : "";
  if (embed)
    return <iframe src={embed} allow="autoplay; fullscreen" allowFullScreen title="Video" />;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return <video src={url} controls autoPlay playsInline />;
  return null;
}

/** Nothing loads from the video's site until someone presses play. */
export function Video({ url, className, label, children }) {
  const [playing, setPlaying] = useState(false);
  if (playing) return <div className={className}>{playerFor(url)}</div>;
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => (playerFor(url) ? setPlaying(true) : window.open(url, "_blank", "noopener"))}
    >
      {children}
    </button>
  );
}

export function Reviews({ list }) {
  return (
    <div className="rv">
      {list.slice(0, 6).map((review) => (
        <figure key={review.id}>
          {review.stars > 0 && (
            <div>
              <Stars value={review.stars} />
              <span className="vh">{review.stars} out of 5</span>
            </div>
          )}
          {review.video && (
            <Video url={review.video} className="vid" label={`Play ${review.name}’s video`}>
              <i>
                <Icon name="play" />
              </i>
              Play video
            </Video>
          )}
          {review.words && <blockquote>“{review.words}”</blockquote>}
          <figcaption>
            <span className="ini" aria-hidden="true">
              {review.name[0]}
            </span>
            <span>
              {review.name}
              {review.verified && <small>Verified booking</small>}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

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

/** The small bar that follows along, but only while the big buttons are off screen. */
export function FloatingBar({ children }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const seen = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      setAway(!seen.size);
    });
    document
      .querySelectorAll(".ft-do, .close, .foot")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return (
    <div className={away ? "gone" : undefined}>
      <div className="buy float">
        <div className="w">{children}</div>
      </div>
    </div>
  );
}
