"use client";

import { findService } from "@/lib/public-page";
import { BookingDialog } from "./booking/BookingDialog";
import { LandingPage } from "./landing/LandingPage";
import { OpeningSoon } from "./OpeningSoon";
import { PublicPageProvider, usePublicPage } from "./PublicPageProvider";
import { SessionPage } from "./session/SessionPage";

function Shown({ session }) {
  const { view, booking, closeBooking } = usePublicPage();
  if (view.closed) return <OpeningSoon />;
  const service = session && findService(view.services, session);
  return (
    <>
      {service ? <SessionPage service={service} /> : <LandingPage />}
      {booking && <BookingDialog key={booking.key} start={booking} onClose={closeBooking} />}
    </>
  );
}

/** A coach's public page. session, an address or an id, opens that session's own page. */
export function PublicPage({ session, ...provider }) {
  return (
    <PublicPageProvider {...provider}>
      <Shown session={session} />
    </PublicPageProvider>
  );
}
