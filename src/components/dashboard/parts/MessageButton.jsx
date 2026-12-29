"use client";

import { firstName } from "@/lib/text";
import { useDashboard } from "../DashboardProvider";
import { ExternalButton } from "./ExternalButton";

/** Opens WhatsApp or email with the words already written. */
export function MessageButton({ client, kind, booking, className, label, fallback = null }) {
  const { view } = useDashboard();
  const contact = view.contact(client, kind, booking);
  if (!contact) return fallback;
  return (
    <ExternalButton href={contact.href} className={className}>
      {label ? label(contact.how) : `${contact.how} ${firstName(client.name)}`}
    </ExternalButton>
  );
}
