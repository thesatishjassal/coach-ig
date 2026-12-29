import { playfair, sourceSans } from "@/lib/fonts";
import "@/styles/account.css";

export const metadata = { title: "Page not found | Falcoon", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="en-GB" className={`${playfair.variable} ${sourceSans.variable}`}>
      <body>
        <main className="door">
          <div className="box">
            <h1>Page not found</h1>
            <p className="lead">Check the link, or ask the person who sent it to you.</p>
            {/* a full page load: each part of the site has its own layout */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="btn" href="/login">
              Log in to Falcoon
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
