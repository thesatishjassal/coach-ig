"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Select, TextArea } from "@/components/ui/Field";
import { Panel, PanelHeader } from "@/components/ui/Panel";
import * as Store from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";
import { firstName, formatMoney, mailLink, whatsappLink } from "@/lib/text";
import { Facts, PaidTag } from "./admin-parts";
import { nameOf } from "./admin-view";
import { useAdmin } from "./AdminProvider";

function AdminForm({ onSave, children, footer }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await onSave(values);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      {children}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {footer(busy)}
    </form>
  );
}

function CoachForm({ coach }) {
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

function ReasonForm({ coach, action, button, said }) {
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

const TOLD = {
  approve: {
    title: "is approved",
    words:
      "you’re approved. Next we’ll book a short call to plan your page. Which day this week suits you?",
  },
  golive: { title: "is live", words: "your page is live and ready to take bookings." },
  on: { title: "is back on", words: "your page is back on and taking bookings again." },
};

/** After a decision, offers to tell the coach from your own WhatsApp or email. */
function TellCoach({ coach, words }) {
  const { closePanel } = useAdmin();
  const text = `Hi ${firstName(nameOf(coach))}, ${words}\n\nFalcoon`;
  const whatsapp = whatsappLink(coach.phone, text);
  const email = mailLink(coach.email, "Your Falcoon page", text);
  return (
    <>
      <p className="ask" style={{ whiteSpace: "pre-line", margin: "0 0 16px" }}>
        {text}
      </p>
      <div className="acts">
        {whatsapp && (
          <a className="btn main" href={whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        )}
        {email && (
          <a className="btn" href={email}>
            Email
          </a>
        )}
        <button type="button" className="btn wide" onClick={closePanel}>
          Not now
        </button>
      </div>
    </>
  );
}

function ClientDetails({ client }) {
  const { state, view } = useAdmin();
  const emails = new Map(state.sales.map((sale) => [sale.id, sale.email]));
  const payments = view
    .saleRows(client.coachId)
    .filter((row) =>
      client.email ? emails.get(row.id) === client.email : row.client === client.name,
    );
  return (
    <>
      <Facts
        style={{ marginTop: 0 }}
        list={[
          ["Coach", view.coachName(client.coachId)],
          ["Email", client.email && <a href={`mailto:${client.email}`}>{client.email}</a>],
          ["Phone", client.phone],
          ["Client since", view.date(client.since)],
          ["Sessions", client.sessions],
          ["Paid", formatMoney(client.spent)],
        ]}
      />
      <h2>Payments</h2>
      <ul className="feed">
        {payments.slice(0, 20).map((payment) => (
          <li key={payment.id}>
            <div className="tap">
              <span>
                <b>{payment.what}</b>
                <span className="mute">
                  {view.date(payment.at)}, {formatMoney(payment.amount)}
                </span>
              </span>
              <PaidTag status={payment.status} />
            </div>
          </li>
        ))}
      </ul>
      {payments.length > 20 && (
        <p className="mute small">Showing the latest 20 of {payments.length}</p>
      )}
    </>
  );
}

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
