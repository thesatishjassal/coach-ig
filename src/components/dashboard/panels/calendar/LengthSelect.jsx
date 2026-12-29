"use client";

import { Select } from "@/components/ui/Field";

export function LengthSelect({ label }) {
  return (
    <Select label={label} name="length" defaultValue="60">
      <option value="30">30 min</option>
      <option value="60">1 hour</option>
      <option value="120">2 hours</option>
      <option value="240">4 hours</option>
    </Select>
  );
}
