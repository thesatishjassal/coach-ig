"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { messageOf } from "@/lib/domain/errors";

/**
 * The short message at the bottom of a screen. tell() shows one. run() does some work and shows what
 * went wrong if it fails. first is a message to start with.
 */
export function useMessage(showFor, first = "") {
  const [message, setMessage] = useState(first);
  const timer = useRef(undefined);

  const hideSoon = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), showFor);
  }, [showFor]);
  useEffect(() => {
    if (first) hideSoon();
    return () => clearTimeout(timer.current);
  }, [first, hideSoon]);

  const tell = useCallback(
    (text) => {
      setMessage(text);
      hideSoon();
    },
    [hideSoon],
  );
  const run = useCallback(
    async (work) => {
      try {
        await work();
      } catch (error) {
        tell(messageOf(error));
      }
    },
    [tell],
  );
  return { message, tell, run };
}
