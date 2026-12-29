"use client";

import { usePublicPage } from "../PublicPageProvider";

export function Price({ service }) {
  const { money } = usePublicPage();
  return (
    <span className="p">
      {money(service.price)}
      {service.was > service.price && (
        <s aria-label={`Usually ${money(service.was)}`}>{money(service.was)}</s>
      )}
    </span>
  );
}
