import { kindOf, NICHES } from "@/lib/domain/niches";
import * as Types from "@/lib/domain/page-content";

/** The kinds of work, as the choices inside a select. An older kind still shows for whoever has it. */
export function NicheOptions({ current }) {
  return (
    <>
      {NICHES.map(({ group, kinds }) => (
        <optgroup key={group} label={group}>
          {kinds.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </optgroup>
      ))}
      {current && !kindOf(current) && Types.T[current] && (
        <option value={current}>{Types.T[current].label}</option>
      )}
    </>
  );
}
