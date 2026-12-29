"use client";

import { ConnectionRow } from "./ConnectionRow";

/** Each connection is a logo, a name and one button. */
export function ConnectionRows({ names }) {
  return (
    <ul className="rows">
      {names.map((name) => (
        <ConnectionRow key={name} name={name} />
      ))}
    </ul>
  );
}
