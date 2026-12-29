"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./Icon";

/** The side panel. Escape, the close button or a click outside closes it. */
export function Panel({ id, side, onClose, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [id]);

  return (
    <dialog
      ref={dialog}
      className={`panel ${side ?? ""}`}
      aria-labelledby="panel-title"
      onClose={(event) => event.target === dialog.current && onClose()}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="panel-in" key={id}>
        {children}
      </div>
    </dialog>
  );
}

export function PanelHeader({ title, sub, onClose }) {
  return (
    <div className="ptop">
      <div>
        <h2 id="panel-title">{title}</h2>
        {sub && <p className="mute">{sub}</p>}
      </div>
      <button className="btn icon" type="button" onClick={onClose} aria-label="Close">
        <Icon name="x" />
      </button>
    </div>
  );
}
