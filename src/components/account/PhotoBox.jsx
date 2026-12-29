"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { messageOf } from "@/lib/domain/errors";
import { PHOTO, shrinkImage } from "@/lib/images";
import { useAccount } from "./AccountProvider";

/** An empty frame you tap, drop a picture on, or paste into. */
export function PhotoBox({ slot, source, label, main }) {
  const { save, tell } = useAccount();
  const box = useRef(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const me = slot === "me";

  async function put(file) {
    setBusy(true);
    try {
      await save({ do: "photo", slot, data: file ? await shrinkImage(file, PHOTO) : "" });
      tell(file ? "Photo saved" : "Photo removed");
    } catch (error) {
      tell(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  const latest = useRef(put);
  useEffect(() => {
    latest.current = put;
  });

  useEffect(() => {
    function paste(event) {
      const file = event.clipboardData?.files[0];
      if (!file?.type.startsWith("image/")) return;
      const focused = document.activeElement?.closest("[data-photo-box]");
      if (focused ? focused === box.current : main) void latest.current(file);
    }
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [main]);

  const classes = ["pic", me ? "me" : "wide", source && "has", busy && "busy", over && "over"];
  return (
    <div
      ref={box}
      data-photo-box
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files[0]) void put(event.dataTransfer.files[0]);
      }}
    >
      <label className={classes.filter(Boolean).join(" ")}>
        {source ? (
          <Picture src={source} alt={label} />
        ) : (
          <span>
            <Icon name={me ? "coaches" : "photos"} />
            <b>Add a photo</b>
            <small>{me ? "A phone photo is fine" : "Optional"}</small>
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          aria-label={`${source ? "Change" : "Add"} photo: ${label}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void put(file);
          }}
        />
      </label>
      {source && (
        <div className="under">
          <button type="button" className="link" onClick={() => put(null)}>
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
