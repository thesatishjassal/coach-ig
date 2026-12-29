"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Makes a component live. Give it a call from index.js and, as with useEffect, what the call depends on:
 *
 *   const { data, loading, error, reload } = useApi(() => api.services.list(slug), [slug]);
 *
 * Options:
 *   initial  what the page already has, so it isn't asked for twice
 *   every    ask again after this many milliseconds, while the tab is in view
 *   onData   called with each new answer
 */
export function useApi(load, needs = [], { initial, every = 0, onData } = {}) {
  const [{ data, error }, setState] = useState({ data: initial, error: null });
  /* moves on with every change, so an older answer arriving late is ignored */
  const turn = useRef(0);
  const latest = useRef(onData);
  useEffect(() => {
    latest.current = onData;
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps -- the component lists them
  const ask = useCallback(load, needs);

  const take = useCallback((next) => {
    setState((old) => (old.data === next && !old.error ? old : { data: next, error: null }));
    latest.current?.(next);
  }, []);

  const reload = useCallback(async () => {
    const mine = turn.current;
    try {
      const next = await ask();
      if (mine === turn.current) take(next);
    } catch (reason) {
      if (mine === turn.current) setState((old) => ({ ...old, error: reason }));
    }
  }, [ask, take]);

  /** Saves something and shows what comes back: change(() => api.services.add(slug, service)). */
  const change = useCallback(
    async (save, pick = (answer) => answer) => {
      turn.current += 1;
      try {
        const answer = await save();
        take(pick(answer));
        return answer;
      } finally {
        turn.current += 1;
      }
    },
    [take],
  );

  const known = initial !== undefined;
  useEffect(() => {
    const refresh = () => void (document.hidden || reload());
    const first = known ? undefined : setTimeout(reload, 0);
    const again = every ? setInterval(refresh, every) : undefined;
    if (every) document.addEventListener("visibilitychange", refresh);
    return () => {
      turn.current += 1;
      clearTimeout(first);
      clearInterval(again);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload, every, known]);

  return { data, error, loading: data === undefined && !error, reload, change };
}

/**
 * Sends a form and keeps track of how it went:
 *
 *   const { send, busy, error } = useSend(api.services.add);
 *   <button disabled={busy} onClick={() => send(slug, service)}>Add</button>
 *
 * send() answers with what came back, or true if that's nothing. After a failure it answers with
 * undefined, and error says what went wrong.
 */
export function useSend(save) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(...details) {
    setBusy(true);
    setError("");
    try {
      return (await save(...details)) ?? true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }
  return { send, busy, error, setError };
}
