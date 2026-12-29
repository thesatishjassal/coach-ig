"use client";

import { useState } from "react";
import { Field, Select, Switch, TextArea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { DAYS, hhmm, mins } from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { PanelTop, SaveForm } from "../parts";
import { CARD_LABELS } from "../view";

/** Saves, closes the panel and says so. */
function useSave() {
  const { act, closePanel, tell } = useDashboard();
  return async (action, payload) => {
    await act(action, payload);
    closePanel();
    tell("Saved");
  };
}

function ProfileSetting() {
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

const DAY_NAMES = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function NumberSelect({ label, name, value, options }) {
  const all = options.some(([option]) => option === value)
    ? options
    : [...options, [value, String(value)]];
  return (
    <Select label={label} name={name} defaultValue={value}>
      {all.map(([option, text]) => (
        <option key={option} value={option}>
          {text}
        </option>
      ))}
    </Select>
  );
}

/** A sensible next stretch of hours after the ones already there. */
function nextRange(ranges) {
  const last = ranges.at(-1)?.[1];
  if (!last) return ["09:00", "17:00"];
  const start = last < "20:00" ? hhmm(mins(last) + 60) : "09:00";
  return [start, hhmm(Math.min(1425, mins(start) + 180))];
}

function HoursSetting() {
  const { account, hours } = useDashboard().state;
  const save = useSave();
  const [week, setWeek] = useState(hours.week);
  const setDay = (day, ranges) => setWeek({ ...week, [day]: ranges });
  return (
    <SaveForm
      onSave={(data) =>
        save("saveHours", {
          ...Object.fromEntries(data),
          takingBookings: account.takingBookings,
          week,
        })
      }
    >
      {DAYS.map((day) => (
        <div className="day" key={day}>
          <span className="sw">{DAY_NAMES[day]}</span>
          <div className="times">
            {week[day].map(([start, end], index) => {
              const set = (range) =>
                setDay(
                  day,
                  week[day].map((old, i) => (i === index ? range : old)),
                );
              return (
                <div className="rng" key={index}>
                  <input
                    type="time"
                    aria-label={`${DAY_NAMES[day]} start`}
                    value={start}
                    onChange={(event) => set([event.target.value, end])}
                  />
                  <span>to</span>
                  <input
                    type="time"
                    aria-label={`${DAY_NAMES[day]} finish`}
                    value={end}
                    onChange={(event) => set([start, event.target.value])}
                  />
                  <button
                    type="button"
                    className="btn icon"
                    aria-label="Remove these hours"
                    onClick={() =>
                      setDay(
                        day,
                        week[day].filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
              );
            })}
            {!week[day].length && <span className="none">Closed</span>}
          </div>
          <button
            type="button"
            className="text"
            onClick={() => setDay(day, [...week[day], nextRange(week[day])])}
          >
            Add hours
          </button>
        </div>
      ))}
      <div style={{ height: 20 }} />
      <NumberSelect
        label="Gap between sessions"
        name="gap"
        value={hours.gap}
        options={[
          [0, "None"],
          [5, "5 min"],
          [10, "10 min"],
          [15, "15 min"],
          [30, "30 min"],
        ]}
      />
      <NumberSelect
        label="Shortest notice"
        name="noticeHours"
        value={hours.noticeHours}
        options={[
          [1, "1 hour"],
          [4, "4 hours"],
          [12, "12 hours"],
          [24, "1 day"],
          [48, "2 days"],
        ]}
      />
      <NumberSelect
        label="How far ahead"
        name="aheadDays"
        value={hours.aheadDays}
        options={[
          [14, "2 weeks"],
          [30, "1 month"],
          [60, "2 months"],
          [90, "3 months"],
        ]}
      />
    </SaveForm>
  );
}

function TimeOffSetting() {
  const { state, view, act, run, tell } = useDashboard();
  const { timeOff } = state.hours;
  return (
    <>
      {timeOff.length ? (
        <ul className="lines">
          {timeOff.map((off) => (
            <li key={off.id} className="row" style={{ justifyContent: "space-between" }}>
              <span>
                <b>{off.label}</b>
                <br />
                <span className="mute">
                  {view.dayName(off.from)}
                  {off.to !== off.from && ` to ${view.dayName(off.to)}`}
                </span>
              </span>
              <button
                type="button"
                className="text"
                onClick={() =>
                  run(async () => {
                    await act("removeTimeOff", { id: off.id });
                    tell("Time off removed");
                  })
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mute">No time off planned.</p>
      )}
      <SaveForm
        /* empty again after each one is added */
        key={timeOff.length}
        style={{ marginTop: 16 }}
        sticky={false}
        submit="Add time off"
        onSave={async (data) => {
          await act("addTimeOff", Object.fromEntries(data));
          tell("Time off added");
        }}
      >
        <div className="pair">
          <Field label="From" name="from" type="date" required />
          <Field label="To" name="to" type="date" required />
        </div>
        <Field label="Label" name="label" placeholder="Holiday" />
      </SaveForm>
    </>
  );
}

function CardsSetting() {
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

const TAXES = [
  ["none", "No"],
  ["VAT", "VAT (UK)"],
  ["GST", "GST"],
];

function InvoiceSetting() {
  const { state, openPanel } = useDashboard();
  const { invoice } = state.auto;
  const save = useSave();
  const [tax, setTax] = useState(invoice.tax);
  return (
    <>
      <SaveForm
        onSave={(data) => save("saveInvoice", { ...Object.fromEntries(data), on: data.has("on") })}
      >
        <p className="mute" style={{ marginBottom: 14 }}>
          Every payment gets its own numbered invoice. You don’t have to do anything.
        </p>
        <Switch name="on" label="Make invoices for me" defaultChecked={invoice.on} />
        <Field
          label="Name on the invoice"
          name="legal"
          defaultValue={invoice.legal}
          maxLength={120}
          placeholder={state.account.business || state.account.name}
          hint="Your own name, or your registered company name."
        />
        <TextArea
          label="Business address"
          name="address"
          defaultValue={invoice.address}
          rows={3}
          maxLength={300}
        />
        <fieldset className="two-way tax">
          <legend className="lab">Do you charge tax?</legend>
          {TAXES.map(([kind, label]) => (
            <label key={kind}>
              <input
                type="radio"
                name="tax"
                value={kind}
                checked={tax === kind}
                onChange={() => setTax(kind)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="mute small" style={{ margin: "10px 0 16px" }}>
          Not registered for VAT or GST? Choose No. If you’re not sure, ask an accountant before you
          switch it on.
        </p>
        {/* kept in the form while hidden, so switching to No and back loses nothing */}
        <div hidden={tax === "none"}>
          <div className="pair">
            <Field label="Tax number" name="taxNo" defaultValue={invoice.taxNo} maxLength={30} />
            <Field
              label="Rate (%)"
              name="rate"
              type="number"
              min={0}
              max={50}
              step="0.1"
              defaultValue={invoice.rate}
            />
          </div>
          <p className="mute small" style={{ marginBottom: 16 }}>
            Your prices already include it. A £60 session stays £60.
          </p>
        </div>
        <details className="more">
          <summary>Invoice numbers</summary>
          <Field
            label="Starts with"
            name="prefix"
            defaultValue={invoice.prefix}
            maxLength={12}
            hint={`The next one is ${invoice.prefix}${String(invoice.next).padStart(4, "0")}.`}
          />
        </details>
      </SaveForm>
      <div className="under">
        <button type="button" className="text" onClick={() => openPanel({ kind: "invoice" })}>
          See the latest invoice
        </button>
      </div>
    </>
  );
}

const SETTINGS = {
  profile: ["Contact details", ProfileSetting],
  hours: ["Working hours", HoursSetting],
  off: ["Time off", TimeOffSetting],
  cards: ["Your notifications", CardsSetting],
  invoice: ["Invoices and tax", InvoiceSetting],
};

export function SettingPanel({ setting }) {
  const [title, Form] = SETTINGS[setting];
  return (
    <>
      <PanelTop title={title} />
      <Form />
    </>
  );
}
