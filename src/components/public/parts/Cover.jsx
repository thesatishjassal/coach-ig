"use client";

import { Picture } from "@/components/ui/Picture";

export function Cover({ service }) {
  if (service.image) return <Picture src={service.image} alt="" loading="lazy" />;
  return (
    <span className="blank">
      <b>{service.minutes}</b>minutes
    </span>
  );
}
