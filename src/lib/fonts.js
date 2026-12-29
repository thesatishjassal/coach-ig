import localFont from "next/font/local";

/* Dashboard and admin */
export const hanken = localFont({
  src: "../fonts/hanken-grotesk.woff2",
  weight: "100 900",
  variable: "--font-hanken",
});
export const baskerville = localFont({
  src: "../fonts/libre-baskerville.woff2",
  weight: "400 700",
  variable: "--font-baskerville",
});

/* Everything a coach or client sees before the dashboard */
export const playfair = localFont({
  src: [
    { path: "../fonts/playfair-display.woff2", weight: "400 900", style: "normal" },
    { path: "../fonts/playfair-display-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-playfair",
});
export const sourceSans = localFont({
  src: "../fonts/source-sans-3.woff2",
  weight: "200 900",
  variable: "--font-source-sans",
});
