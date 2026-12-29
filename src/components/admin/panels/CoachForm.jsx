"use client";

import { useRouter } from "next/navigation";
import { Field, Select } from "@/components/ui/Field";
import * as Types from "@/lib/domain/page-content";
import { firstName } from "@/lib/text";
import { nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { AdminForm } from "./AdminForm";

export function CoachForm({ coach }) {
  const { act, tell, closePanel } = useAdmin();
  const router = useRouter();
  async function save(values) {
    const result = await act(coach ? "edit" : "add", { ...values, id: coach?.id });
    closePanel();
    tell(coach ? "Saved" : "Coach added");
    if (!coach) router.push(`/admin/coaches/${result.id}`);
  }
  return (
    <AdminForm
      onSave={save}
      footer={(busy) => (
        <div className="savebar">
          <button className="btn main" disabled={busy}>
            {coach ? "Save" : "Add coach"}
          </button>
        </div>
      )}
    >
      {coach?.here ? (
        <p className="mute" style={{ marginBottom: 16 }}>
          {firstName(nameOf(coach))} changes their own name and contact details in their dashboard.
        </p>
      ) : (
        <>
          <Field label="Name" name="name" defaultValue={coach?.name} required maxLength={80} />
          <Field label="Business" name="business" defaultValue={coach?.business} />
          <Select label="Type of coach" name="type" defaultValue={coach?.type ?? "nutrition"}>
            {Object.entries(Types.T).map(([key, type]) => (
              <option key={key} value={key}>
                {type.label}
              </option>
            ))}
          </Select>
          <Field label="Email" name="email" type="email" defaultValue={coach?.email} required />
          <Field label="Phone" name="phone" type="tel" defaultValue={coach?.phone} />
          <Field label="Town or city" name="place" defaultValue={coach?.place} />
        </>
      )}
      <Field
        label="Monthly fee, £"
        name="fee"
        type="number"
        min={0}
        max={10000}
        step="0.01"
        inputMode="decimal"
        required
        defaultValue={coach?.fee ?? 19}
      />
    </AdminForm>
  );
}
