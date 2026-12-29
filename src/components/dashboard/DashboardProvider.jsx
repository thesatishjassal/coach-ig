"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api, useApi } from "@/api";
import { useMessage } from "@/components/ui/use-message";
import { usePanel } from "@/components/ui/use-panel";
import { useCards } from "./use-cards";
import { createView } from "./view";

/** Where on the page each form's changes show, when that isn't a section of its own. */
export const FOCUS = {
  top: "hero",
  brand: "hero",
  offer: "close",
  thanks: "faqs",
  foot: "foot",
};

/** Opening a form scrolls the preview to what it changes. */
function firstDraft(panel) {
  if (panel.kind === "part") return { focus: { key: FOCUS[panel.key] ?? panel.key } };
  if (panel.kind === "session" && panel.id) return { focus: { id: panel.id } };
  return null;
}

const DashboardContext = createContext(null);

export function useDashboard() {
  const value = useContext(DashboardContext);
  if (!value) throw new Error("useDashboard needs a DashboardProvider around it");
  return value;
}

/** Everything the coach's screens share: their records, saving a change, messages and the panel. */
export function DashboardProvider({ slug, site, initialState, initialNow, children }) {
  const [now, setNow] = useState(initialNow);
  const [draft, setDraft] = useState(null);
  const { message, tell, run } = useMessage(3500);
  const { panel, ...panels } = usePanel();
  const { cards, showCards, dismissCards } = useCards(slug);

  const onData = useCallback(
    (next) => {
      setNow(Date.now());
      showCards(next);
    },
    [showCards],
  );
  /* new bookings and payments appear by themselves */
  const {
    data: state,
    error,
    change,
  } = useApi(() => api.dashboard.load(slug), [slug], {
    initial: initialState,
    every: 10_000,
    onData,
  });
  /* what the page came with was new when it was drawn, on the server */
  useEffect(() => {
    const timer = setTimeout(() => onData(initialState), 0);
    return () => clearTimeout(timer);
  }, [onData, initialState]);

  const lost = useRef(false);
  useEffect(() => {
    if (error && !lost.current)
      tell(error.status === 401 ? error.message : "Can’t reach the server. Trying again.");
    if (!error && lost.current) tell("Back online");
    lost.current = !!error;
  }, [error, tell]);

  /** Any call in api.dashboard that answers with the coach's records: ask("refund", booking.id). */
  const ask = useCallback(
    async (name, ...details) => {
      const answer = await change(
        () => api.dashboard[name](slug, ...details),
        (saved) => saved.state,
      );
      return answer.result ?? {};
    },
    [slug, change],
  );
  /** One change to the records: act("saveProfile", profile). They are listed in lib/domain/booking.js. */
  const act = useCallback((action, payload) => ask("act", action, payload), [ask]);

  const { openPanel: open, closePanel: close } = panels;
  const openPanel = useCallback(
    (content) => {
      setDraft(firstDraft(content));
      open(content);
    },
    [open],
  );
  const closePanel = useCallback(() => {
    setDraft(null);
    close();
  }, [close]);

  const view = useMemo(() => createView(state, now, slug, site), [state, now, slug, site]);
  return (
    <DashboardContext.Provider
      value={{
        slug,
        state,
        view,
        act,
        ask,
        run,
        tell,
        message,
        panel,
        openPanel,
        closePanel,
        draft,
        setDraft,
        cards,
        dismissCards,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}
