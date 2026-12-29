"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api, useApi } from "@/api";
import { useMessage } from "@/components/ui/use-message";
import { usePanel } from "@/components/ui/use-panel";
import { createAdminView, isSample, withoutSamples } from "./admin-view";

const AdminContext = createContext(null);

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin needs an AdminProvider around it");
  return value;
}

/** Everything the founder's screens share: the records, saving a change, messages and the panel. */
export function AdminProvider({ initialState, initialNow, children }) {
  const [now, setNow] = useState(initialNow);
  /* until a real coach joins, the samples show how it all looks */
  const [samples, setSamples] = useState(() => initialState.coaches.every(isSample));
  const { message, tell, run } = useMessage(4000);
  const { panel, openPanel, closePanel } = usePanel();

  /* new bookings and payments appear by themselves */
  const { data: everything, change } = useApi(() => api.founder.load(), [], {
    initial: initialState,
    every: 15_000,
    onData: () => setNow(Date.now()),
  });
  const act = useCallback(
    async (action, payload) => {
      const answer = await change(
        () => api.founder.act(action, payload),
        (saved) => saved.state,
      );
      return answer.result ?? {};
    },
    [change],
  );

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
        panel,
        openPanel,
        closePanel,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
