"use client";

import { TextArea } from "@/components/ui/Field";
import { toLines } from "../fields/text";

export function LinesForm({ value, onChange, ...input }) {
  return (
    <TextArea
      {...input}
      defaultValue={value.join("\n")}
      onChange={(event) => onChange(toLines(event.target.value))}
    />
  );
}
