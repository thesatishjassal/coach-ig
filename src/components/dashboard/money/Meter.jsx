"use client";

/** A figure with a bar showing how big a part it is. share is from 0 to 1. */
export function Meter({ label, value, share, note }) {
  return (
    <li>
      <span>{label}</span>
      <b className="num">{value}</b>
      <i>
        <em style={{ width: `${share ? Math.max(1, share * 100) : 0}%` }} />
      </i>
      <span className="mute small">{note}</span>
    </li>
  );
}
