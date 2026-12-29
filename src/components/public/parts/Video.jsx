"use client";

import { useState } from "react";

/** A player for the kinds of link coaches use. Null when it has to open on its own site. */
function playerFor(url) {
  const youtube =
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{6,})/.exec(url);
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
  const embed = youtube
    ? `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1`
    : vimeo
      ? `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`
      : "";
  if (embed)
    return <iframe src={embed} allow="autoplay; fullscreen" allowFullScreen title="Video" />;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return <video src={url} controls autoPlay playsInline />;
  return null;
}

/** Nothing loads from the video's site until someone presses play. */
export function Video({ url, className, label, children }) {
  const [playing, setPlaying] = useState(false);
  if (playing) return <div className={className}>{playerFor(url)}</div>;
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => (playerFor(url) ? setPlaying(true) : window.open(url, "_blank", "noopener"))}
    >
      {children}
    </button>
  );
}
