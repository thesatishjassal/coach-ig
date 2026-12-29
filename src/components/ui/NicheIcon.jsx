/** A small drawing for each kind of work: gold shapes with dark lines, like the logo. */
const DRAWINGS = {
  training: (
    <>
      <rect className="g" x="9" y="14" width="7" height="20" rx="2.5" />
      <rect className="g" x="32" y="14" width="7" height="20" rx="2.5" />
      <path d="M16 24h16M5 19.5v9M43 19.5v9" />
    </>
  ),
  yoga: (
    <>
      <circle className="g" cx="24" cy="11" r="4.5" />
      <path d="M24 17v11M24 19c-5 2-9 6-12.5 11M24 19c5 2 9 6 12.5 11" />
      <path
        className="g"
        d="M8 37c5-5.5 11-8 16-8s11 2.5 16 8c-5.5 2.5-11 2.5-16 0-5 2.5-10.5 2.5-16 0z"
      />
    </>
  ),
  nutrition: (
    <>
      <path
        className="g"
        d="M24 17c-3-3-13-3-14 7-.8 8 5 16 9.5 16 2 0 3-1 4.5-1s2.5 1 4.5 1C33 40 38.8 32 38 24c-1-10-11-10-14-7z"
      />
      <path d="M24 17c0-4 1-6 3-8M27 11c2-4 6-5 9-4-1 4-5 6-9 4z" />
    </>
  ),
  wellbeing: (
    <>
      <path className="g" d="M29 8a15.5 15.5 0 1 0 11 22A13.5 13.5 0 0 1 29 8z" />
      <path d="M36 11v6M33 14h6M41 20v4M39 22h4" />
    </>
  ),
  life: (
    <>
      <path className="g" d="M5 40 21 17l8 11 4-5 10 17z" />
      <path d="M21 17V6l9 3.5-9 3.5" />
    </>
  ),
  counselling: (
    <>
      <path
        className="g"
        d="M7 10h22a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H17l-7 6v-6H7a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"
      />
      <path d="M36 19h5a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-2v5l-6-5H23M11 16.5h14M11 21h9" />
    </>
  ),
  physio: (
    <g transform="rotate(-45 24 24)">
      <rect x="4" y="15.5" width="40" height="17" rx="8.5" />
      <rect className="g" x="16" y="15.5" width="16" height="17" />
      <path d="M21 21.5v.01M27 21.5v.01M21 26.5v.01M27 26.5v.01" strokeWidth="2.6" />
    </g>
  ),
  speech: (
    <>
      <path
        className="g"
        d="M9 8h30a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 7v-7H9a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"
      />
      <path d="M21 26.5V15l9-2v11.5" />
      <circle cx="18.8" cy="26.5" r="2.3" />
      <circle cx="27.8" cy="24.5" r="2.3" />
    </>
  ),
  complementary: (
    <>
      <circle className="g" cx="24" cy="24" r="18" />
      <path d="M24 24c0-2 3-2 3 .5 0 3.5-6.5 3.5-6.5-1 0-6 10.5-6 10.5 1.5 0 8.5-15 8-15-2 0-11 19-10.5 19 2" />
    </>
  ),
};

export function NicheIcon({ name, size = 48 }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="niche"
      /* inline, because the stylesheets size every svg as a small icon */
      style={{ width: size, height: size, strokeWidth: 1.8 }}
    >
      {DRAWINGS[name]}
    </svg>
  );
}
