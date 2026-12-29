"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/api";
import { Field, Switch } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";

export function PasswordSetting() {
  const { tell, closePanel } = useDashboard();
  const [shown, setShown] = useState(false);
  const type = shown ? "text" : "password";
  async function save(data) {
    await api.auth.password(Object.fromEntries(data));
    closePanel();
    tell("Password changed. Other devices are logged out.");
  }
  return (
    <>
      <SaveForm submit="Change password" onSave={save}>
        <Field
          label="Current password"
          name="current"
          type={type}
          autoComplete="current-password"
          maxLength={200}
          required
        />
        <Field
          label="New password"
          name="password"
          type={type}
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
          hint="8 characters or more. Three random words are strong and easy to remember."
        />
        <Switch
          label="Show passwords"
          checked={shown}
          onChange={(event) => setShown(event.target.checked)}
        />
      </SaveForm>
      <div className="under">
        <Link className="text" href="/forgot">
          Forgot it? Email me a link
        </Link>
      </div>
    </>
  );
}
