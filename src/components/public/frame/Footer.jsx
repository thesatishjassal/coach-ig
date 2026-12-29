"use client";

import { usePublicPage } from "../PublicPageProvider";
import { Logo } from "./Header";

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

export function Footer() {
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
            {view.company && (
              <>
                <br />
                {view.company.name}, registered in {view.company.place}, number{" "}
                {view.company.number}
                {view.company.address && `. Registered office: ${view.company.address}`}
              </>
            )}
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
