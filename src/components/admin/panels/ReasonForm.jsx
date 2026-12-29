"use client";

import { TextArea } from "@/components/ui/Field";
import { useAdmin } from "../AdminProvider";
import { AdminForm } from "./AdminForm";

export function ReasonForm({ coach, action, button, said }) {
  const { act, tell, closePanel } = useAdmin();
  return (
    <AdminForm
      onSave={async ({ why }) => {
        await act(action, { id: coach.id, why });
        closePanel();
        tell(said);
      }}
      footer={(busy) => (
        <div className="acts">
          <button type="button" className="btn" onClick={closePanel}>
            Cancel
          </button>
          <button className="btn main" disabled={busy}>
            {button}
          </button>
        </div>
      )}
    >
      <TextArea label="Reason, for your own records (optional)" name="why" maxLength={300} />
    </AdminForm>
  );
}
