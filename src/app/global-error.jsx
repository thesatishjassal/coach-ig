"use client";

import { playfair, sourceSans } from "@/lib/fonts";
import "@/styles/account.css";

/** The last resort, when a whole page breaks. It replaces the layout, so it brings its own. */
export default function GlobalError({ retry }) {
  return (
    <html lang="en-GB" className={`${playfair.variable} ${sourceSans.variable}`}>
      <body>
        <title>Something went wrong | Falcoon</title>
        <main className="door">
          <div className="box">
            <h1>Something went wrong</h1>
            <p className="lead">It’s our side, not yours. Please try again.</p>
            <button type="button" className="btn" onClick={() => retry()}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
