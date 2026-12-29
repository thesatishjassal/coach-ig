"use client";

/** Panels that show something the client gets: an email, an invoice, or the page itself. */
import { useDeferredValue, useRef, useState } from "react";
import { Field, TextArea } from "@/components/ui/Field";
import { copyText } from "@/lib/api";
import * as Auto from "@/lib/domain/automation";
import * as Store from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";
import { PanelTop, SaveForm } from "../parts";
import { Preview } from "../Preview";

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

/** One invoice, or the latest when no booking is given. */
export function InvoicePanel({ id, credit }) {
  const { slug, state, view, tell, openPanel } = useDashboard();
  const paper = useRef(null);
  const booking = id
    ? Store.byId(state.bookings, id)
    : state.bookings
        .filter((b) => b.invoice)
        .sort((a, b) => ((a.invoice?.at ?? "") < (b.invoice?.at ?? "") ? 1 : -1))[0];
  if (!booking?.invoice) {
    return (
      <PanelTop
        title="No invoices yet"
        sub="Your first invoice appears after your first payment."
      />
    );
  }
  const isCredit = !!credit && !!booking.credit;
  const path = `/${slug}/invoice/${booking.invoice.key}`;

  return (
    <>
      <PanelTop
        title={isCredit ? `Credit note ${booking.credit?.no}` : `Invoice ${booking.invoice.no}`}
        sub={view.client(booking.clientId).name}
      />
      <div className="paper">
        <iframe ref={paper} title="Invoice" src={`${path}?embed=1${isCredit ? "&credit=1" : ""}`} />
      </div>
      <div className="acts">
        <button
          type="button"
          className="btn main"
          onClick={() => paper.current?.contentWindow?.print()}
        >
          Save as PDF or print
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => copyText(view.absolute(path) + (isCredit ? "?credit=1" : ""), tell)}
        >
          Copy link
        </button>
        {booking.credit && (
          <button
            type="button"
            className="btn wide"
            onClick={() => openPanel({ kind: "invoice", id: booking.id, credit: !isCredit })}
          >
            {isCredit ? "See the invoice" : "See the credit note"}
          </button>
        )}
      </div>
    </>
  );
}

export function MyPagePanel() {
  return (
    <>
      <PanelTop title="My page" />
      <Preview size="phone" />
    </>
  );
}
