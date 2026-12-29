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
import { createAdminView, isSample, withoutSamples } from "./admin-view";

const AdminContext = createContext(null);

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin needs an AdminProvider around it");
  return value;
}

export function AdminProvider({ initialState, initialNow, children }) {
  const pathname = usePathname();
  const [everything, setState] = useState(initialState);
  /* until a real coach joins, the samples show how it all looks */
  const [samples, setSamples] = useState(() => initialState.coaches.every(isSample));
  const [now, setNow] = useState(initialNow);
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(null);
  const timer = useRef(undefined);
  /** Counts changes made here, so a slower refresh can't put an older copy back. */
  const changes = useRef(0);

  const take = useCallback((next) => {
    setState(next);
    setNow(Date.now());
  }, []);
  const tell = useCallback((text) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4000);
  }, []);
  const act = useCallback(
    async (action, payload) => {
      changes.current++;
      try {
        const answer = await callApi("/admin/api/action", {
          action,
          payload,
        });
        take(answer.state);
        return answer.result ?? {};
      } finally {
        changes.current++;
      }
    },
    [take],
  );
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
    async function refresh() {
      if (document.hidden) return;
      const before = changes.current;
      try {
        const next = await callApi("/admin/api/state");
        if (before === changes.current) take(next);
      } catch {
        /* tries again at the next turn */
      }
    }
    const every = setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(every);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [take]);

  const state = useMemo(
    () => (samples ? everything : withoutSamples(everything)),
    [everything, samples],
  );
  const view = useMemo(() => createAdminView(state, now), [state, now]);
  return (
    <AdminContext.Provider
      value={{
        state,
        view,
        samples,
        setSamples,
        hasSamples: everything.coaches.some(isSample),
        act,
        run,
        tell,
        message,
        /* moving to another screen closes the panel */
        panel: opened?.path === pathname ? opened.content : null,
        openPanel: (content) => setOpened({ content, path: pathname }),
        closePanel: () => setOpened(null),
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
