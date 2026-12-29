"use client";

import { useCallback, useState } from "react";
import { byId } from "@/lib/domain/booking";

/** Notifications that arrived since this device last showed one. */
function takeFresh(state, slug) {
  const key = `falcoon-shown-${slug}`;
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

/** The notifications that pop up in the corner, five at most. Reading one takes its card away. */
export function useCards(slug) {
  const [cards, setCards] = useState([]);
  const showCards = useCallback(
    (state) => {
      const fresh = takeFresh(state, slug);
      setCards((old) => {
        const unread = old.filter((id) => byId(state.notifications, id)?.read === false);
        return [...fresh, ...unread].slice(0, 5);
      });
    },
    [slug],
  );
  const dismissCards = useCallback(
    (id) => setCards((old) => (id ? old.filter((card) => card !== id) : [])),
    [],
  );
  return { cards, showCards, dismissCards };
}
