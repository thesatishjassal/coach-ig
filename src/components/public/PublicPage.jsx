"use client";

import { LandingPage } from "./LandingPage";
import { PublicPageProvider, usePublicPage } from "./PublicPageProvider";
import { SessionPage } from "./SessionPage";

function Shown({ serviceId }) {
  const { view } = usePublicPage();
  const service = view.services.find((s) => s.id === serviceId);
  return service ? <SessionPage service={service} /> : <LandingPage />;
}

export function PublicPage({ serviceId, ...provider }) {
  return (
    <PublicPageProvider {...provider}>
      <Shown serviceId={serviceId} />
    </PublicPageProvider>
  );
}
