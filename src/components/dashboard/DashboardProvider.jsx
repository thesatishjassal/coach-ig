"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { callApi } from "@/lib/api";
import * as Store from "@/lib/domain/booking";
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

const SHOWN = "falcoon-shown";

/** Notifications that arrived since this device last showed one. */
function takeFresh(state, slug) {
  const key = `${SHOWN}-${slug}`;
  try {
    const from = localStorage.getItem(key) || "";
    const latest = state.notifications[0]?.at;
    if (latest && latest > from) localStorage.setItem(key, latest);
    return state.notifications
      .filter((n) => !n.read && n.at > from && state.account.cards[n.type] !== false)
      .map((n) => n.id);
  } catch {
    return [];
  }
}

export function DashboardProvider({ slug, site, initialState, initialNow, children }) {
  const pathname = usePathname();
  const [state, setState] = useState(initialState);
  const [now, setNow] = useState(initialNow);
  const [opened, setOpened] = useState(null);
  const [draft, setDraft] = useState(null);
  const [cards, setCards] = useState([]);
  const [message, setMessage] = useState("");
  const messageTimer = useRef(undefined);
  /** Counts the coach's own changes, so a slower refresh can't put an older copy back. */
  const changes = useRef(0);
  const offline = useRef(false);

  const tell = useCallback((text) => {
    setMessage(text);
    clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(""), 3500);
  }, []);

  const take = useCallback(
    (next) => {
      setState(next);
      setNow(Date.now());
      const fresh = takeFresh(next, slug);
      setCards((old) =>
        [...fresh, ...old.filter((id) => Store.byId(next.notifications, id)?.read === false)].slice(
          0,
          5,
        ),
      );
    },
    [slug],
  );

  const change = useCallback(
    async (what, payload) => {
      changes.current++;
      try {
        const answer = await callApi(`/${slug}/api/${what}`, payload);
        take(answer.state);
        return answer.result ?? {};
      } finally {
        changes.current++;
      }
    },
    [slug, take],
  );
  const act = useCallback((action, payload) => change("action", { action, payload }), [change]);
  const ask = useCallback(async (what, payload) => void (await change(what, payload)), [change]);
  const run = useCallback(
    async (work) => {
      try {
        await work();
      } catch (error) {
        tell(error instanceof Error ? error.message : String(error));
      }
    },
    [tell],
  );

  /* new bookings and payments appear by themselves */
  useEffect(() => {
    let last = "";
    async function refresh() {
      if (document.hidden) return;
      const before = changes.current;
      try {
        const next = await callApi(`/${slug}/api/state`);
        if (offline.current) {
          offline.current = false;
          tell("Back online");
        }
        if (before !== changes.current) return;
        const text = JSON.stringify(next);
        if (text !== last) take(next);
        else setNow(Date.now());
        last = text;
      } catch {
        if (!offline.current) tell("Can’t reach the server. Trying again.");
        offline.current = true;
      }
    }
    const first = setTimeout(() => {
      setNow(Date.now());
      setCards(takeFresh(initialState, slug).slice(0, 5));
    }, 0);
    const timer = setInterval(refresh, 10_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [slug, initialState, take, tell]);

  const openPanel = useCallback(
    (content) => {
      setDraft(firstDraft(content));
      setOpened({ content, path: pathname });
    },
    [pathname],
  );
  const closePanel = useCallback(() => {
    setDraft(null);
    setOpened(null);
  }, []);
  const dismissCards = useCallback(
    (id) => setCards((old) => (id ? old.filter((card) => card !== id) : [])),
    [],
  );

  const view = useMemo(() => createView(state, now, slug, site), [state, now, slug, site]);
  /* moving to another screen closes the panel */
  const panel = opened?.path === pathname ? opened.content : null;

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
