"use client";

import { useEffect, useRef, useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { OfferClock } from "../parts/OfferClock";
import { PageLink } from "../parts/PageLink";
import { shortDay } from "../days";
import { usePublicPage } from "../PublicPageProvider";
import { useMenu } from "./use-menu";

export function Logo() {
  const { view } = usePublicPage();
  const name = view.business || view.name;
  return (
    <PageLink className="logo" label={`${name}, home`}>
      {view.page.logo ? <Picture src={view.page.logo} alt="" /> : name}
    </PageLink>
  );
}

function MenuLinks({ onGo }) {
  return useMenu().map(([key, label]) => (
    <li key={key}>
      <PageLink part={key} onGo={onGo}>
        {label}
      </PageLink>
    </li>
  ));
}

export function Header({ service }) {
  const { slug, view, open, book } = usePublicPage();
  const [menuOpen, setMenuOpen] = useState(false);
  const burger = useRef(null);
  const hasMenu = useMenu().length > 0;

  useEffect(() => {
    if (!menuOpen) return;
    function close(event) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      burger.current?.focus();
    }
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [menuOpen]);

  return (
    <>
      {view.notice && (
        <p className="only-you">
          <b>{view.notice.title}</b> {view.notice.text}
          {view.mine && " Only you can see this page."}{" "}
          {view.notice.link && (
            <a
              href={
                view.notice.link[0].startsWith("/")
                  ? view.notice.link[0]
                  : `/${slug}/${view.notice.link[0]}`
              }
              target="_top"
            >
              {view.notice.link[1]}
            </a>
          )}
        </p>
      )}
      {open && view.offer && (
        <p className="strip">
          <span>
            <b>{view.offer.percent}% off</b> every session until {shortDay(view.offer.ends)}
          </span>
          <OfferClock until={view.offer.until} />
        </p>
      )}
      <header className={`top ${menuOpen ? "open" : ""}`}>
        <div className="w">
          <Logo />
          <nav aria-label="Main">
            <ul className="nav" id="nav">
              <MenuLinks onGo={() => setMenuOpen(false)} />
            </ul>
          </nav>
          {open && (
            <button
              type="button"
              className="btn hb"
              onClick={() =>
                book({ serviceId: (service ?? view.services[0]).id, choose: !service })
              }
            >
              Book a session
            </button>
          )}
          {hasMenu && (
            <button
              ref={burger}
              type="button"
              className="burger"
              aria-expanded={menuOpen}
              aria-controls="nav"
              aria-label="Menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <i />
              <i />
            </button>
          )}
        </div>
      </header>
    </>
  );
}
