"use client";

import { Panel, PanelHeader } from "@/components/ui/Panel";
import * as Store from "@/lib/domain/booking";
import { firstName } from "@/lib/text";
import { nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";
import { ClientDetails } from "./ClientDetails";
import { CoachForm } from "./CoachForm";
import { ReasonForm } from "./ReasonForm";
import { TellCoach, TOLD } from "./TellCoach";

function contentFor(panel, coach) {
  if (panel.kind === "client")
    return [panel.client.name, <ClientDetails key="client" client={panel.client} />];
  if (panel.kind === "form" && !panel.id) return ["Add a coach", <CoachForm key="add" />];
  if (!coach) return ["That coach isn’t here any more", null];
  const name = nameOf(coach);
  switch (panel.kind) {
    case "form":
      return [`Edit ${name}`, <CoachForm key="edit" coach={coach} />];
    case "decline":
      return [
        `Decline ${name}?`,
        <ReasonForm
          key="decline"
          coach={coach}
          action="decline"
          button="Decline"
          said="Declined"
        />,
      ];
    case "off":
      return [
        `Switch off ${name}?`,
        <div key="off">
          <p style={{ marginBottom: 16 }}>
            Their page closes and nobody new can book. Sessions already booked still go ahead, and{" "}
            {firstName(name)} can still sign in to see them.
          </p>
          <ReasonForm coach={coach} action="off" button="Switch off" said="Switched off" />
        </div>,
      ];
    case "told":
      return [
        `${name} ${TOLD[panel.what].title}`,
        <TellCoach key="told" coach={coach} words={TOLD[panel.what].words} />,
      ];
  }
}

export function AdminPanel() {
  const { state, panel, closePanel } = useAdmin();
  if (!panel) return null;
  const coach = panel.kind === "client" ? undefined : Store.byId(state.coaches, panel.id);
  const [title, body] = contentFor(panel, coach);
  return (
    <Panel id={JSON.stringify(panel)} onClose={closePanel}>
      <PanelHeader title={title} onClose={closePanel} />
      {body}
    </Panel>
  );
}
