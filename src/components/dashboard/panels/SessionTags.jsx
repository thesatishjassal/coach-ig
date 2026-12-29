"use client";

import { Field, Select } from "@/components/ui/Field";
import { FORMATS, PAYS, PLATFORMS, tagsOf } from "@/lib/domain/session-tags";
import { useDashboard } from "../DashboardProvider";
import { URL_FIELD } from "./fields/text";
import { Choice } from "./settings/Choice";

const PRICES = [
  ["paid", "Paid"],
  ["free", "Free"],
];

/** How a session runs: who comes, whether it's paid, how, and where. children is the price and length. */
export function SessionTags({ value, free, onFree, onChange, children }) {
  const { view } = useDashboard();
  const { format, pay, platform } = tagsOf(value);
  const missing = ["google", "zoom"].includes(platform) && !view.linked(platform);
  return (
    <>
      <Choice
        label="Who is in it?"
        name="format"
        options={FORMATS}
        value={format}
        onChange={(next) => onChange({ format: next })}
      />
      {format === "group" && (
        <p className="mute small tagnote">
          For now, one booking takes the whole time. One person books for the group.
        </p>
      )}
      <Choice
        label="Price"
        name="cost"
        options={PRICES}
        value={free ? "free" : "paid"}
        onChange={(next) => onFree(next === "free")}
      />
      {children}
      {!free && (
        <>
          <Choice
            label="How do they pay?"
            name="pay"
            options={PAYS}
            value={pay}
            onChange={(next) => onChange({ pay: next })}
          />
          {pay === "offline" && (
            <p className="mute small tagnote">
              They book first and pay you directly, by bank transfer or cash. Mark it paid in the
              booking.
            </p>
          )}
        </>
      )}
      <Select
        label="Where do you meet?"
        value={platform}
        onChange={(event) => onChange({ platform: event.target.value })}
        hint={missing ? "Connect it first in Settings, then Meetings." : undefined}
      >
        {PLATFORMS.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
      {platform === "other" && (
        <Field
          label="Link to join"
          value={value.joinLink ?? ""}
          onChange={(event) => onChange({ joinLink: event.target.value })}
          {...URL_FIELD}
          hint="Such as Microsoft Teams. Clients get it when they book."
        />
      )}
    </>
  );
}
