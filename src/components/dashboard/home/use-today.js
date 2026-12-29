"use client";

import { useEffect, useState } from "react";
import { pickToday } from "./today-list";

/** Keeps today's five on this device, with any ticked off by hand. Starts again each day. */
export function useToday(slug, day, keys) {
  const name = `falcoon-today-${slug}`;
  const [memory, setMemory] = useState(null);
  const now = keys.join("|");
  useEffect(() => {
    const timer = setTimeout(() => {
      let old = null;
      try {
        old = JSON.parse(localStorage.getItem(name) ?? "null");
      } catch {
        /* private browsing: the list still works, it just starts again on a reload */
      }
      setMemory((held) => {
        const kept = [held, old].find((x) => x?.day === day) ?? { picked: [], ticked: [] };
        return { ...kept, day, picked: pickToday(kept.picked, now ? now.split("|") : []) };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [name, day, now]);
  useEffect(() => {
    if (!memory) return;
    try {
      localStorage.setItem(name, JSON.stringify(memory));
    } catch {
      /* the same */
    }
  }, [name, memory]);
  return {
    picked: memory?.picked ?? pickToday([], keys),
    ticked: memory?.ticked ?? [],
    tick: (key) => setMemory((held) => held && { ...held, ticked: [...held.ticked, key] }),
  };
}
