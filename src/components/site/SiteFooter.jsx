import Link from "next/link";
import { FalcoonLogo } from "@/components/ui/FalcoonLogo";
import { COMPANY } from "@/lib/company";

const COLUMNS = [
  [
    "Product",
    [
      ["/#how-it-works", "How it works"],
      ["/#features", "Features"],
      ["/pricing", "Pricing"],
    ],
  ],
  [
    "Coaches",
    [
      ["/register", "Start free"],
      ["/login", "Log in"],
      ["/help", "Help"],
    ],
  ],
  [
    "Legal",
    [
      ["/terms", "Terms"],
      ["/privacy", "Privacy"],
    ],
  ],
];

/** The company's name, number and address have to be here by UK law. They come from lib/company.js. */
export function SiteFooter() {
  const { legalName, name, number, address, email } = COMPANY;
  const details = [legalName || name, number && `Company number ${number}`, address];
  return (
    <footer className="foot">
      <div>
        <div className="about">
          <Link className="mark" href="/">
            <FalcoonLogo height={48} />
          </Link>
          <p>
            Booking pages, payments and reminders for UK coaches and therapists who sell sessions
            online.
          </p>
          {email && <a href={`mailto:${email}`}>{email}</a>}
        </div>
        {COLUMNS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2>{title}</h2>
            <ul>
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="legalline">
        © {new Date().getFullYear()} {details.filter(Boolean).join(". ")}
      </p>
    </footer>
  );
}
