"use client";

import { whatsappLink } from "@/lib/text";
import { usePublicPage } from "../PublicPageProvider";

export function AskOnWhatsapp({ service }) {
  const { view } = usePublicPage();
  if (!view.whatsapp) return null;
  const name = view.name.split(" ")[0];
  const about = service ? ` about the ${service.name.toLowerCase()}` : "";
  return (
    <p className="ask">
      Not sure yet?{" "}
      <a
        href={whatsappLink(view.whatsapp, `Hi ${name}, I have a question${about}.`)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Ask {name} on WhatsApp
      </a>
    </p>
  );
}
