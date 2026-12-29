"use client";

import { Switch } from "@/components/ui/Field";
import { useDashboard } from "../../DashboardProvider";
import { SaveForm } from "../../parts/SaveForm";
import { CARD_LABELS } from "../../view";
import { useSave } from "./use-save";

export function CardsSetting() {
  const { account } = useDashboard().state;
  const save = useSave();
  const kinds = Object.entries(CARD_LABELS);
  return (
    <SaveForm
      onSave={(data) =>
        save("saveCards", {
          cards: Object.fromEntries(kinds.map(([kind]) => [kind, data.has(kind)])),
        })
      }
    >
      <p className="mute" style={{ marginBottom: 12 }}>
        Everything is kept in Notifications. Choose what also pops up in the corner.
      </p>
      {kinds.map(([kind, label]) => (
        <Switch
          key={kind}
          name={kind}
          label={label}
          defaultChecked={account.cards[kind] !== false}
        />
      ))}
    </SaveForm>
  );
}
