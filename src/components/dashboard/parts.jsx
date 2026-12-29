"use client";

/** Small pieces used on several dashboard screens. */
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { PanelHeader } from "@/components/ui/Panel";
import { firstName } from "@/lib/text";
import { useDashboard } from "./DashboardProvider";

export function PageHead({ title, children }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

/** A link that leaves the dashboard, in its own tab. Nothing when there's no address. */
export function ExternalButton({ href, className = "", children }) {
  if (!href) return null;
  return (
    <a className={`btn ${className}`} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** Opens WhatsApp or email with the words already written. */
export function MessageButton({ client, kind, booking, className, label, fallback = null }) {
  const { view } = useDashboard();
  const contact = view.contact(client, kind, booking);
  if (!contact) return fallback;
  return (
    <ExternalButton href={contact.href} className={className}>
      {label ? label(contact.how) : `${contact.how} ${firstName(client.name)}`}
    </ExternalButton>
  );
}

export function PaymentTag({ booking }) {
  const { payment, status, price } = booking;
  if (payment === "refunded") return <span className="tag">Refunded</span>;
  if (payment === "paid") {
    return status === "cancelled" ? (
      <span className="tag bad">Refund due</span>
    ) : (
      <span className="tag good">Paid</span>
    );
  }
  if (!price) return <span className="tag">Free</span>;
  return status === "cancelled" ? (
    <span className="tag">Not charged</span>
  ) : (
    <span className="tag wait">Not paid</span>
  );
}

export function StatusTag({ booking }) {
  const { view } = useDashboard();
  switch (view.status(booking)) {
    case "now":
      return <span className="tag good">On now</span>;
    case "done":
      return <span className="tag">Done</span>;
    case "cancelled":
      return <span className="tag bad">Cancelled</span>;
    case "no-show":
      return <span className="tag wait">No-show</span>;
    default:
      return null;
  }
}

/** The client's initials with a small picture of what happened. */
export function NotificationFace({ notification }) {
  const { view } = useDashboard();
  return (
    <span className="face">
      <Avatar name={view.client(notification.clientId).name} />
      <i className={`ic ${notification.type}`}>
        <Icon name={notification.type} />
      </i>
    </span>
  );
}

/** A panel title with its close button. */
export function PanelTop({ title, sub }) {
  const { closePanel } = useDashboard();
  return <PanelHeader title={title} sub={sub} onClose={closePanel} />;
}

export function SaveForm({
  onSave,
  submit = "Save",
  sticky = true,
  submitClass = "btn main",
  extra,
  children,
  ...form
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSave(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {extra ? (
        <div className="row">
          <button className={submitClass} disabled={busy}>
            {submit}
          </button>
          {extra}
        </div>
      ) : (
        <button className={submitClass} disabled={busy}>
          {submit}
        </button>
      )}
    </>
  );
  return (
    <form {...form} onSubmit={save}>
      {children}
      {sticky ? <div className="savebar">{footer}</div> : footer}
    </form>
  );
}

/** One line of a list: two lines of text you can tap, and something on the right. */
export function RowButton({ icon, title, sub, onClick, trailing }) {
  return (
    <li>
      <button className="tap" type="button" onClick={onClick}>
        {icon && (
          <span className="ico">
            <Icon name={icon} />
          </span>
        )}
        <span>
          <b>{title}</b>
          <span className="mute">{sub}</span>
        </span>
      </button>
      {trailing}
    </li>
  );
}

export const Chevron = () => (
  <span className="go" aria-hidden="true">
    <Icon name="right" />
  </span>
);

/** What happened while connecting an account, said once. */
export function useSayOnce(message) {
  const { tell } = useDashboard();
  useEffect(() => {
    if (!message) return;
    tell(message);
    /* so reloading doesn't say it again */
    window.history.replaceState(null, "", window.location.pathname);
  }, [message, tell]);
}

/** One web address with its own save button. */
export function UrlForm({ label, placeholder = "https://", button, value, said, onSave }) {
  const { tell } = useDashboard();
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get("url"));
    setBusy(true);
    try {
      await onSave(url);
      tell(said);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label className="f">
        <span>{label}</span>
        <span className="inline">
          <input name="url" type="url" placeholder={placeholder} defaultValue={value} />
          <button className="btn" disabled={busy}>
            {button}
          </button>
        </span>
      </label>
    </form>
  );
}
