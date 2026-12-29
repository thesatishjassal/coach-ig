"use client";

import { Panel } from "@/components/ui/Panel";
import { useDashboard } from "./DashboardProvider";
import { BlockedPanel } from "./panels/calendar/BlockedPanel";
import { BlockPanel } from "./panels/calendar/BlockPanel";
import { MovePanel } from "./panels/calendar/MovePanel";
import { NewBookingPanel } from "./panels/calendar/NewBookingPanel";
import { SlotPanel } from "./panels/calendar/SlotPanel";
import { AddReviewPanel } from "./panels/AddReviewPanel";
import { BillingPanel } from "./panels/billing/BillingPanel";
import { ReceiptPanel } from "./panels/billing/ReceiptPanel";
import { BookingPanel } from "./panels/booking/BookingPanel";
import { AskReviewPanel } from "./panels/AskReviewPanel";
import { ClientPanel } from "./panels/ClientPanel";
import { CreatePanel } from "./panels/CreatePanel";
import { InvoicePanel } from "./panels/InvoicePanel";
import { MyPagePanel } from "./panels/MyPagePanel";
import { RulePanel } from "./panels/RulePanel";
import { PartPanel } from "./panels/page/PartPanel";
import { SessionPanel } from "./panels/SessionPanel";
import { SettingPanel } from "./panels/settings/SettingPanel";

function Content({ panel }) {
  switch (panel.kind) {
    case "booking":
      return <BookingPanel id={panel.id} after={panel.after} />;
    case "client":
      return <ClientPanel id={panel.id} />;
    case "create":
      return <CreatePanel />;
    case "new":
      return <NewBookingPanel clientId={panel.clientId} day={panel.day} time={panel.time} />;
    case "move":
      return <MovePanel id={panel.id} />;
    case "slot":
      return <SlotPanel day={panel.day} time={panel.time} />;
    case "block":
      return <BlockPanel />;
    case "blocked":
      return <BlockedPanel id={panel.id} />;
    case "ask-review":
      return <AskReviewPanel />;
    case "add-review":
      return <AddReviewPanel id={panel.id} />;
    case "rule":
      return <RulePanel ruleKey={panel.key} />;
    case "invoice":
      return <InvoicePanel id={panel.id} credit={panel.credit} />;
    case "billing":
      return <BillingPanel part={panel.key} />;
    case "receipt":
      return <ReceiptPanel no={panel.no} />;
    case "setting":
      return <SettingPanel setting={panel.key} />;
    case "part":
      return <PartPanel part={panel.key} />;
    case "session":
      return <SessionPanel id={panel.id} />;
    case "my-page":
      return <MyPagePanel />;
  }
}

/** Forms about the page open on the left, so the preview stays in view. */
const sideOf = ({ kind }) =>
  kind === "part" || kind === "session"
    ? "lft"
    : kind === "invoice" || kind === "receipt" || kind === "my-page"
      ? "full"
      : undefined;

export function DashboardPanel() {
  const { panel, closePanel } = useDashboard();
  if (!panel) return null;
  return (
    <Panel id={JSON.stringify(panel)} side={sideOf(panel)} onClose={closePanel}>
      <Content panel={panel} />
    </Panel>
  );
}
