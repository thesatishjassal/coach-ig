"use client";

import { useState } from "react";
import { useAdmin } from "../AdminProvider";

export function CoachNote({ coach }) {
  const { act, run, tell } = useAdmin();
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note");
    setBusy(true);
    await run(async () => {
      await act("note", { id: coach.id, note });
      tell("Note saved");
    });
    setBusy(false);
  }
  return (
    <section className="block">
      <h2>Note</h2>
      <form onSubmit={save}>
        <label className="f">
          <span className="vh">Note</span>
          <textarea
            name="note"
            maxLength={2000}
            placeholder="Only Falcoon sees this"
            defaultValue={coach.note}
          />
        </label>
        <button className="btn" disabled={busy}>
          Save note
        </button>
      </form>
    </section>
  );
}
