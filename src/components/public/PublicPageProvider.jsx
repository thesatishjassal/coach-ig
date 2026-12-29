"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { callApi } from "@/lib/api";
import * as Store from "@/lib/domain/booking";
import { syncClock } from "@/lib/server-clock";
import { formatDay, formatMoney } from "@/lib/text";
import { BookingDialog } from "./BookingDialog";

const PublicPageContext = createContext(null);

export function usePublicPage() {
  const value = useContext(PublicPageContext);
  if (!value) throw new Error("usePublicPage needs a PublicPageProvider around it");
  return value;
}

let token = "";
/** Marks this visitor's held time, so it still looks free to them. Made once per visit, in the browser only. */
export function visitorToken() {
  token ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  return token;
}

export const shortDay = (day) =>
  formatDay(day, { weekday: "short", day: "numeric", month: "short" });
export const longDay = (day) => formatDay(day, { weekday: "long", day: "numeric", month: "long" });

export function PublicPageProvider({ slug, view: sent, paymentIntent, goTo, children }) {
  const router = useRouter();
  const preview = !!goTo;
  const [fresh, setFresh] = useState(null);
  const [booking, setBooking] = useState(null);
  const view = fresh && !preview && fresh.now > sent.now ? fresh : sent;

  /* only the coach sees a page that isn’t open yet, and nobody can book on it */
  const closed = view.notice ? `${view.notice.title} ${view.notice.text}` : "";

  useEffect(() => syncClock(sent.now), [sent.now]);

  const book = useCallback((start) => setBooking({ ...start, key: Date.now() }), []);
  const send = useCallback(
    async (action, payload) => {
      if (preview) {
        if (action === "hold") return { until: Date.now() + 600_000 };
        throw new Error("This is a preview. Open your page to test a booking.");
      }
      if (closed && action === "hold") throw new Error(closed);
      return callApi(`/${slug}/api/${action}`, payload);
    },
    [preview, slug, closed],
  );
  const refresh = useCallback(async () => {
    if (preview) return;
    try {
      const next = await callApi(`/${slug}/api/page?t=${visitorToken()}`);
      if (next.closed) router.refresh();
      else setFresh(next);
    } catch {
      /* the times already shown stay, and the server checks again before booking */
    }
  }, [preview, slug, router]);

  const firstService = view.services[0]?.id;
  useEffect(() => {
    if (!paymentIntent || !firstService) return;
    window.history.replaceState(null, "", window.location.pathname);
    send("paid", { id: paymentIntent }).then(
      (result) => {
        book({ serviceId: firstService, result });
        void refresh();
      },
      (error) => book({ serviceId: firstService, choose: true, error: error.message }),
    );
  }, [paymentIntent, firstService, send, book, refresh]);

  const value = useMemo(
    () => ({
      slug,
      view,
      preview,
      open: view.takingBookings && view.services.length > 0,
      money: (amount) => (amount ? formatMoney(amount, view.currency) : "Free"),
      nextFree(service) {
        const days = view.slots[service.minutes] ?? {};
        const day = Object.keys(days).sort()[0];
        return view.takingBookings && day ? { day, time: days[day][0] } : null;
      },
      book,
      goTo,
      send,
      refresh,
    }),
    [slug, view, preview, book, goTo, send, refresh],
  );

  return (
    <PublicPageContext.Provider value={value}>
      {children}
      {booking && (
        <BookingDialog key={booking.key} start={booking} onClose={() => setBooking(null)} />
      )}
    </PublicPageContext.Provider>
  );
}

/** The soonest a visitor could be seen, whichever session it is. */
export function useSoonest() {
  const { view, open, nextFree, book } = usePublicPage();
  const service = open ? view.services.find((s) => nextFree(s)) : undefined;
  const next = service && nextFree(service);
  if (!service || !next) return null;
  return {
    label: `${shortDay(next.day)}, ${next.time}`,
    pick: () => book({ serviceId: service.id, choose: true, ...next }),
  };
}

export const daysOf = (view, service) => view.slots[service.minutes] ?? {};
export const mondayOf = (day) => Store.addDays(day, -Store.weekday(day));
