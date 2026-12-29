import { initials } from "@/lib/text";
import { Picture } from "./Picture";

/** Always the same colour for the same name, so people are easy to spot in a list. */
const colourOf = (name) => [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 6;

/** A round photo, or the person's initials. */
export function Avatar({ name, photo, position, size }) {
  return (
    <span
      className={`ava ${size ?? ""} ${photo ? "" : `c${colourOf(name || "?")}`}`}
      aria-hidden={photo ? undefined : true}
    >
      {photo ? (
        <Picture
          src={photo}
          alt=""
          style={position ? { objectPosition: `${position} 20%` } : undefined}
        />
      ) : (
        initials(name || "?")
      )}
    </span>
  );
}
