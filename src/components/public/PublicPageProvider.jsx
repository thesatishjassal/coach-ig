"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, useApi } from "@/api";
import { serverTime } from "@/lib/server-clock";
import { formatMoney } from "@/lib/text";
import { daysOf } from "./days";
import { countVisit, visitorToken } from "./visitor";

const PublicPageContext = createContext(null);

export function usePublicPage() {
  const value = useContext(PublicPageContext);
  if (!value) throw new Error("usePublicPage needs a PublicPageProvider around it");
  return value;
}

/**
 * Everything the public page's parts share: the coach's details, free times and opening the booking
 * window. goTo is only given by the dashboard's preview, where nothing is really booked.
 */
export function PublicPageProvider({ slug, view: sent, goTo, children }) {
  const preview = !!goTo;
  const [booking, setBooking] = useState(null);
  const { data, reload } = useApi(() => api.page.load(slug, visitorToken()), [slug], {
    initial: sent,
  });
  const view = preview ? sent : data;

  /* only the coach and Falcoon see a page that isn’t open yet, and nobody can book on it */
  const shut = view.notice ? `${view.notice.title} ${view.notice.text}` : "";

  const refresh = useCallback(async () => {
    /* if this fails, the times already shown stay, and the server checks again before booking */
    if (!preview) await reload();
  }, [preview, reload]);

  /** Any call in api.page: send("hold", choice). */
  const send = useCallback(
    async (name, details) => {
      if (preview) {
        if (name === "hold") return { until: Date.now() + 600_000 };
        throw new Error("This is a preview. Open your page to test a booking.");
      }
      if (shut && name === "hold") throw new Error(shut);
      return api.page[name](slug, details);
    },
    [preview, slug, shut],
  );
  const book = useCallback((start) => setBooking({ ...start, key: Date.now() }), []);
  const closeBooking = useCallback(() => setBooking(null), []);

  /* the page may be a kept copy, up to a minute old, and the coach sees more than everyone else */
  const { now } = sent;
  useEffect(() => {
    if (preview) return;
    countVisit(slug).then(({ mine }) => {
      if (mine || serverTime() - now > 60_000) void refresh();
    });
  }, [preview, slug, now, refresh]);

  /* some banks have a page of their own, which sends the visitor back here after paying */
  const firstService = view.services[0]?.id;
  useEffect(() => {
    const paid = new URLSearchParams(window.location.search).get("payment_intent");
    if (preview || !paid || !firstService) return;
    window.history.replaceState(null, "", window.location.pathname);
    send("paidByCard", paid).then(
      (result) => {
        book({ serviceId: firstService, result });
        void refresh();
      },
      (error) => book({ serviceId: firstService, choose: true, error: error.message }),
    );
  }, [preview, firstService, send, book, refresh]);

  const value = useMemo(
    () => ({
      slug,
      view,
      preview,
      open: view.takingBookings && view.services.length > 0,
      money: (amount) => (amount ? formatMoney(amount, view.currency) : "Free"),
      nextFree(service) {
        const days = daysOf(view, service);
        const day = Object.keys(days).sort()[0];
        return view.takingBookings && day ? { day, time: days[day][0] } : null;
      },
      booking,
      book,
      closeBooking,
      goTo,
      send,
      refresh,
    }),
    [slug, view, preview, booking, book, closeBooking, goTo, send, refresh],
  );
  return <PublicPageContext.Provider value={value}>{children}</PublicPageContext.Provider>;
}
