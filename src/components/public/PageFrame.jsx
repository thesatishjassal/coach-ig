"use client";

import { useEffect, useRef, useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { brandCss } from "@/lib/brand";
import { OfferClock, PageLink } from "./pieces";
import { shortDay, usePublicPage } from "./PublicPageProvider";

const MENU = [
  ["sessions", "Sessions"],
  ["about", "About"],
  ["reviews", "Reviews"],
  ["faqs", "Questions"],
];

/** Only the parts that are on the page. */
function useMenu() {
  const { services, page } = usePublicPage().view;
  return MENU.filter(
    ([key]) =>
      page.sections.includes(key) && (key === "sessions" ? services.length : page[key].length) > 0,
  );
}

function Logo() {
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

function Header({ service }) {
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

function OutLink({ href, children }) {
  if (!href) return null;
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    </li>
  );
}

function Footer() {
  const { view } = usePublicPage();
  const { page } = view;
  const canTalk = page.email || view.whatsapp || page.instagram || page.facebook || page.youtube;
  return (
    <footer className="foot" id="foot">
      <div className="w">
        <div className="ends">
          <div className="fb">
            <Logo />
            <p>
              {view.name}, {page.role}
              {page.place && (
                <>
                  <br />
                  {page.place}
                </>
              )}
            </p>
          </div>
          {canTalk && (
            <div>
              <h2>Get in touch</h2>
              <ul>
                {page.email && (
                  <li>
                    <a href={`mailto:${page.email}`}>{page.email}</a>
                  </li>
                )}
                <OutLink href={view.whatsapp && `https://wa.me/${view.whatsapp}`}>WhatsApp</OutLink>
                <OutLink href={page.instagram}>Instagram</OutLink>
                <OutLink href={page.facebook}>Facebook</OutLink>
                <OutLink href={page.youtube}>YouTube</OutLink>
              </ul>
            </div>
          )}
        </div>
        <div className="end">
          <p>
            © {view.today.slice(0, 4)} {view.business || view.name}
            {page.address && `. ${page.address}`}
          </p>
          {(page.privacy || page.terms) && (
            <ul>
              <OutLink href={page.privacy}>Privacy</OutLink>
              <OutLink href={page.terms}>Terms</OutLink>
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}

/** The coach's brand colour. It's part of the page, so nothing changes colour while loading. */
export const BrandStyle = ({ colour }) => (
  <style dangerouslySetInnerHTML={{ __html: brandCss(colour) }} />
);

export function PageFrame({ service, children }) {
  const { view } = usePublicPage();
  return (
    <>
      <BrandStyle colour={view.page.brand} />
      <Header service={service} />
      <main className="mainp">{children}</main>
      <Footer />
    </>
  );
}
