"use client";

import Link from "next/link";
import { usePublicPage } from "../PublicPageProvider";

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
