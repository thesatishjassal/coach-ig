interface AuthIllustrationProps {
  className: string;
}

export function AuthIllustration({ className }: AuthIllustrationProps) {
  return (
    <svg
      aria-labelledby="auth-art-title auth-art-description"
      className={className}
      role="img"
      viewBox="0 0 360 260"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title id="auth-art-title">A coaching page with a new booking</title>
      <desc id="auth-art-description">
        A client chooses a coaching session from a coach’s booking page.
      </desc>
      <defs>
        <linearGradient id="artBackground" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#d9e3ff" />
          <stop offset="1" stopColor="#f2e8ff" />
        </linearGradient>
        <linearGradient id="artPhoto" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f3b795" />
          <stop offset="1" stopColor="#b36d83" />
        </linearGradient>
      </defs>
      <circle cx="320" cy="34" fill="#809cff" opacity=".5" r="22" />
      <circle cx="30" cy="217" fill="#9ab1ff" opacity=".35" r="29" />
      <rect fill="url(#artBackground)" height="228" rx="24" width="326" x="17" y="16" />
      <rect fill="#fff" height="184" rx="16" width="264" x="36" y="35" />
      <circle cx="61" cy="60" fill="#09235e" r="8" />
      <path d="M57 60h8M61 56v8" stroke="#fff" strokeLinecap="round" strokeWidth="1.5" />
      <rect fill="#1b2a48" height="5" rx="2.5" width="76" x="76" y="57" />
      <rect fill="#e8ecf4" height="4" rx="2" width="43" x="76" y="67" />
      <rect fill="#f4f6fa" height="86" rx="11" width="86" x="50" y="91" />
      <circle cx="93" cy="122" fill="url(#artPhoto)" r="19" />
      <path d="M66 169c3-17 13-26 27-26s24 9 27 26" fill="#647cba" />
      <rect fill="#1d2940" height="6" rx="3" width="83" x="149" y="100" />
      <rect fill="#c5ccd9" height="4" rx="2" width="67" x="149" y="114" />
      <rect fill="#c5ccd9" height="4" rx="2" width="82" x="149" y="124" />
      <rect fill="#e8ecf4" height="4" rx="2" width="56" x="149" y="134" />
      <rect fill="#0c2a6b" height="22" rx="7" width="88" x="149" y="148" />
      <rect fill="#fff" height="3" rx="1.5" width="47" x="169" y="157" />
      <rect fill="#fff" height="105" rx="13" width="112" x="218" y="125" />
      <rect fill="#263a66" height="5" rx="2.5" width="46" x="231" y="140" />
      <rect fill="#e8ecf4" height="4" rx="2" width="27" x="231" y="151" />
      <g fill="#eef2fa">
        <rect height="17" rx="5" width="17" x="231" y="164" />
        <rect height="17" rx="5" width="17" x="253" y="164" />
        <rect height="17" rx="5" width="17" x="275" y="164" />
        <rect height="17" rx="5" width="17" x="297" y="164" />
        <rect height="17" rx="5" width="17" x="231" y="186" />
        <rect fill="#dfe8ff" height="17" rx="5" width="17" x="253" y="186" />
        <rect height="17" rx="5" width="17" x="275" y="186" />
        <rect height="17" rx="5" width="17" x="297" y="186" />
      </g>
      <circle cx="313" cy="99" fill="#fff" r="22" />
      <circle cx="313" cy="99" fill="#17784f" r="15" />
      <path
        d="m306 99 5 5 9-10"
        fill="none"
        stroke="#fff"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
    </svg>
  );
}
