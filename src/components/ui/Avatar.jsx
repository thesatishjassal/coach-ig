import { initials } from "@/lib/text";
import { Picture } from "./Picture";

/** A round photo, or the person's initials. */
export function Avatar({ name, photo, position, size }) {
  return (
    <span className={`ava ${size ?? ""}`} aria-hidden={photo ? undefined : true}>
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
