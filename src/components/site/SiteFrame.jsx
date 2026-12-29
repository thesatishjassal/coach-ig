import Link from "next/link";
import { COMPANY } from "@/lib/company";

/** The header and footer of Falcoon's own website. */
export function SiteFrame({ children }) {
  const { legalName, number, address } = COMPANY;
  return (
    <>
      <header className="bar">
        <div>
          <Link className="mark" href="/">
            Falcoon
          </Link>
          <nav aria-label="Main">
            <Link className="extra" href="/pricing">
              Pricing
            </Link>
            <Link className="extra" href="/help">
              Help
            </Link>
            <Link href="/login">Log in</Link>
            <Link className="btn small" href="/register">
              Sign up
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="foot">
        <div>
          <nav aria-label="Footer">
            <Link href="/pricing">Pricing</Link>
            <Link href="/help">Help</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
          <p>
            {[legalName || COMPANY.name, number && `Company ${number}`, address]
              .filter(Boolean)
              .join(". ")}
          </p>
        </div>
      </footer>
    </>
  );
}
