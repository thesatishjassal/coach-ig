"use client";

import { useDeferredValue, useState } from "react";
import { Field, TextArea } from "@/components/ui/Field";
import * as Auto from "@/lib/domain/automation";
import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";
import { PanelTop } from "../parts/PanelTop";
import { SaveForm } from "../parts/SaveForm";

/** One step: its words, and exactly what the client gets. */
export function RulePanel({ ruleKey }) {
  const { state, view, act, tell, closePanel } = useDashboard();
  const rule = Auto.rule(state.auto, ruleKey);
  const info = Auto.RULES.find((r) => r.k === ruleKey);
  const [subject, setSubject] = useState(rule.subject ?? "");
  const [body, setBody] = useState(rule.body ?? "");
  const words = useDeferredValue({ subject, body });
  if (!info) return <PanelTop title="That step no longer exists" />;

  const booking =
    state.bookings.find((b) => view.status(b) === "upcoming" && b.price > 0) ??
    state.bookings.at(-1);
  let email = "";
  if (booking) {
    const example = {
      ...state,
      page: Types.fill(state.page),
      auto: { ...state.auto, rules: { ...state.auto.rules, [ruleKey]: words } },
      bookings: [
        {
          ...booking,
          reviewKey: "x",
          payment: ruleKey === "unpaid" ? "unpaid" : booking.payment,
        },
      ],
    };
    const job = { kind: ruleKey, bookingId: booking.id, clientId: booking.clientId };
    email = Auto.mail(example, job, "https://example.com")
      .html.replace("padding:28px 12px", "padding:12px")
      .replace("<body", '<base target="_blank"><body');
  }

  return (
    <>
      <PanelTop title={info.label} sub={info.at} />
      <SaveForm
        onSave={async () => {
          await act("saveRule", { k: ruleKey, subject, body });
          closePanel();
          tell("Saved");
        }}
      >
        <Field
          label="Subject"
          maxLength={140}
          required
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        />
        <TextArea
          label="Message"
          rows={9}
          maxLength={2000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          hint="{name}, {session}, {date} and {time} fill themselves in."
        />
        {email && (
          <>
            <p className="lab">What they get</p>
            <div className="paper mailp">
              <iframe title="The email" srcDoc={email} sandbox="allow-popups" />
            </div>
          </>
        )}
      </SaveForm>
    </>
  );
}
