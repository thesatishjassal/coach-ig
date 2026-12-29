"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { logOut } from "@/lib/browser";
import * as Auto from "@/lib/domain/automation";
import { billingOf, CYCLES } from "@/lib/domain/billing";
import { DAYS } from "@/lib/domain/booking";
import { proAlerts, proOf } from "@/lib/domain/professional";
import { formatDay, formatMoney } from "@/lib/text";
import { setTheme, THEMES, useTheme } from "@/lib/theme";
import { useDashboard } from "../DashboardProvider";
import { Chevron } from "../parts/Chevron";
import { PageHead } from "../parts/PageHead";
import { RowButton } from "../parts/RowButton";
import { placeOf } from "../meetings/place-of";

const PLACES = { google: "Google Meet", zoom: "Zoom", own: "Your own link" };

/** Something the coach still has to do, in the warning colour. */
const Todo = ({ children }) => <span className="todo1">{children}</span>;

/** Everything a coach sets once. Each thing is in one place only, and its line says how it stands. */
export function SettingsScreen() {
  const { slug, state, view, act, run, tell, openPanel } = useDashboard();
  const theme = useTheme();
  const { account, hours, auto } = state;
  const open = DAYS.filter((day) => hours.week[day].length).map(
    (day) => day[0].toUpperCase() + day.slice(1),
  );
  const away = hours.timeOff[0];
  const pays = [
    view.linked("stripe") && "Stripe",
    view.linked("paypal") && "PayPal",
    account.paymentLink && "Your payment link",
  ].filter(Boolean);
  const place = PLACES[placeOf(state)];
  const sends = [Auto.mailBy(auto) && "Email", view.linked("whatsapp") && "WhatsApp"].filter(
    Boolean,
  );

  const { cycle, cancelledAt } = billingOf(account);
  const plan = CYCLES[cycle];
  const pro = proOf(account);
  const [alert] = proAlerts(account, view.today);
  const proLine = alert ? (
    <Todo>
      {alert.label} {alert.over ? "ended" : "ends"}{" "}
      {formatDay(alert.day, { day: "numeric", month: "long" })}
    </Todo>
  ) : (
    pro.body || pro.qualification || "Membership, insurance, first aid and DBS"
  );

  const setting = (key, icon, title, sub) => (
    <RowButton
      icon={icon}
      title={title}
      sub={sub}
      onClick={() => openPanel({ kind: "setting", key })}
      trailing={<Chevron />}
    />
  );
  const link = (path, icon, title, sub) => (
    <li>
      <Link className="tap" href={path.startsWith("/") ? path : `/${slug}/${path}`}>
        <span className="ico">
          <Icon name={icon} />
        </span>
        <span>
          <b>{title}</b>
          <span className="mute">{sub}</span>
        </span>
      </Link>
      <Chevron />
    </li>
  );

  return (
    <div className="home">
      <PageHead title="Settings" />
      <h2 className="sub">Bookings</h2>
      <label className="sw live">
        <span>
          <b>Take new bookings</b>
          <span className="mute">
            {account.takingBookings
              ? "Clients can book from your page"
              : "Paused. Your page still shows"}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={account.takingBookings}
          onChange={(event) => {
            const { checked } = event.target;
            void run(async () => {
              await act("saveHours", { ...hours, takingBookings: checked });
              tell(checked ? "Taking bookings again" : "Bookings paused");
            });
          }}
        />
      </label>
      <ul className="feed parts">
        {setting("hours", "clock", "Working hours", open.join(", ") || "Closed every day")}
        {setting(
          "off",
          "away",
          "Time off",
          away ? `${away.label}, ${view.dayName(away.from)}` : "None planned",
        )}
        {link("meetings", "video", "Meetings", place || <Todo>Choose where you meet</Todo>)}
      </ul>
      <h2 className="sub">Money</h2>
      <ul className="feed parts">
        {link(
          "payments",
          "payment",
          "Getting paid",
          pays.join(", ") || <Todo>Clients can’t pay online yet</Todo>,
        )}
        {setting(
          "invoice",
          "invoice",
          "Invoices and tax",
          !auto.invoice.address ? (
            <Todo>Add your business address</Todo>
          ) : auto.invoice.tax === "none" ? (
            "No VAT added"
          ) : (
            `${auto.invoice.tax} at ${auto.invoice.rate}%`
          ),
        )}
      </ul>
      <h2 className="sub">Messages</h2>
      <ul className="feed parts">
        {link(
          "automations",
          "auto",
          "Client messages",
          sends.length ? `By ${sends.join(" and ")}` : <Todo>No emails go out yet</Todo>,
        )}
        {setting("cards", "notifications", "Your notifications", "What pops up while you work")}
      </ul>
      <h2 className="sub">Your account</h2>
      <ul className="feed parts">
        {setting("profile", "clients", "Contact details", account.email || "Name, email and phone")}
        {setting("pro", "check", "Qualifications and insurance", proLine)}
        {link(
          "plan",
          "offer",
          "Plan and billing",
          cancelledAt ? <Todo>Cancelled</Todo> : `${formatMoney(plan.price)} ${plan.per}`,
        )}
        {setting("password", "lock", "Change password", "Logs out your other devices")}
        {link("/help", "chat", "Help", "Short answers")}
        <RowButton icon="logout" title="Log out" sub="On this device" onClick={() => run(logOut)} />
      </ul>
      <div className="theme">
        <b>Appearance</b>
        <Segmented value={theme} options={THEMES} onChange={setTheme} />
      </div>
    </div>
  );
}
