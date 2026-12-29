"use client";

import { Field, Switch } from "@/components/ui/Field";
import { useText } from "./use-text";

export function ThanksForm(props) {
  const { values, set } = props;
  const text = useText(props);
  return (
    <>
      <Field label="What you say after they book" {...text("thanks")} maxLength={160} />
      <Switch
        label="Let people ask me on WhatsApp"
        checked={values.whatsapp}
        onChange={(event) => set({ whatsapp: event.target.checked })}
      />
      <p className="mute small" style={{ marginBottom: 12 }}>
        Uses the phone number in Settings.
      </p>
    </>
  );
}
