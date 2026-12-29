"use client";

import { Field } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { useSave } from "./use-save";

export function ProfileSetting() {
  const { account } = useDashboard().state;
  const save = useSave();
  return (
    <SaveForm onSave={(data) => save("saveProfile", { ...account, ...Object.fromEntries(data) })}>
      <Field
        label="Your name"
        name="name"
        defaultValue={account.name}
        required
        autoComplete="name"
      />
      <Field label="Business name" name="business" defaultValue={account.business} />
      <Field label="Email" name="email" type="email" defaultValue={account.email} />
      <Field label="Phone" name="phone" type="tel" defaultValue={account.phone} />
    </SaveForm>
  );
}
