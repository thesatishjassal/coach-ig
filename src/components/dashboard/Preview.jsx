"use client";

import { useEffect, useRef, useState } from "react";
import { useDashboard } from "./DashboardProvider";
import { previewView } from "./page-draft";

const WIDTH = { phone: 390, wide: 1280 };

/** The real public page in a frame, scaled to fit, with unsaved changes shown as the coach types. */
export function Preview({ size }) {
  const { slug, state, draft } = useDashboard();
  const frame = useRef(null);
  const stage = useRef(null);
  const wasEditing = useRef(false);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow)
        return;
      if (event.data?.falcoon === "ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    /* the frame may have loaded before this was listening */
    frame.current?.contentWindow?.postMessage({ falcoon: "hello" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([entry]) => setBox(entry.contentRect));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(
      () => {
        /* after the form closes, go back to the top of the page */
        const focus = draft?.focus ?? (wasEditing.current ? {} : undefined);
        wasEditing.current = !!draft;
        const message = {
          falcoon: "draft",
          view: previewView(state, draft, Date.now()),
          focus,
        };
        frame.current?.contentWindow?.postMessage(message, window.location.origin);
      },
      draft ? 180 : 0,
    );
    return () => clearTimeout(timer);
  }, [ready, state, draft]);

  const width = WIDTH[size];
  const scale = Math.min(1, box.width / width);
  return (
    <div className={`stage ${size}`} ref={stage}>
      <iframe
        ref={frame}
        title="Preview of your page"
        src={`/${slug}/preview`}
        style={{
          width,
          height: scale ? box.height / scale : 0,
          transform: `scale(${scale})`,
          left: (box.width - width * scale) / 2,
        }}
      />
    </div>
  );
}
