"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/#how-it-works", "How it works"],
  ["/#features", "Features"],
  ["/pricing", "Pricing"],
  ["/help", "Help"],
];

/** The menu in the middle of the header. Small screens find these in the footer. */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="menu" aria-label="Main">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
