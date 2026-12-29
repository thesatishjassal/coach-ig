"use client";

import { Field, TextArea } from "@/components/ui/Field";
import { useText } from "./use-text";

export function AboutForm(props) {
  const text = useText(props);
  return (
    <>
      <TextArea
        label="Your story, in a few lines"
        {...text("about")}
        maxLength={320}
        rows={5}
        hint="Up to 320 letters."
      />
      <Field
        label="Experience"
        {...text("experience")}
        maxLength={80}
        placeholder="8 years of coaching"
      />
      <Field
        label="Where you work"
        {...text("place")}
        maxLength={80}
        placeholder="Leeds, and online"
      />
      <Field label="Languages" {...text("languages")} maxLength={80} placeholder="English" />
    </>
  );
}
