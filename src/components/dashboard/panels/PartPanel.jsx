"use client";

/** Each part of the landing page has its own small form. The preview follows along while typing. */
import { useState } from "react";
import { Field, Select, Switch, TextArea } from "@/components/ui/Field";
import * as Types from "@/lib/domain/page-content";
import { FOCUS, useDashboard } from "../DashboardProvider";
import { pageWith } from "../page-draft";
import { PanelTop, SaveForm } from "../parts";
import { FaqFields, ImageField, toLines, URL_FIELD, useShowProfile } from "./form-fields";

const TITLES = {
  top: "Edit profile",
  pains: "Does this sound like you?",
  about: "About you",
  gains: "What we’ll work on",
  sessions: "Your sessions",
  steps: "How it works",
  faqs: "Questions",
  brand: "Colour and logo",
  offer: "Offer with a countdown",
  thanks: "After they book",
  foot: "Header and footer",
};

const COLOURS = [
  "#012169",
  "#1a5fb4",
  "#23606e",
  "#1f6b43",
  "#8a3560",
  "#b3202f",
  "#c2410c",
  "#4b3bb3",
  "#2b2f36",
];

/** A plain text box for one of the page's settings. */
function useText({ values, set }) {
  return (name) => ({
    name,
    value: values[name],
    onChange: (event) => set({ [name]: event.target.value }),
  });
}

function TopForm(props) {
  const { values, set } = props;
  const text = useText(props);
  /* the starter words follow the type of coach, but never replace the coach's own */
  function changeType(type) {
    const was = Types.T[values.type];
    const next = Types.T[type];
    set({
      type,
      role: values.role === was.role ? next.role : values.role,
      line: values.line === was.line ? next.line : values.line,
    });
  }
  return (
    <>
      <ImageField
        kind="photo"
        label="Change photo"
        value={values.photo}
        onChange={(photo) => set({ photo, photoPosition: "50%" })}
      />
      <Field label="Name" {...text("name")} required maxLength={80} />
      <Field
        label="One line to your clients"
        {...text("line")}
        maxLength={80}
        hint="The first thing they read. Say it the way you’d say it to them."
      />
      <div className="pair">
        <Select
          label="Type of coach"
          value={values.type}
          onChange={(event) => changeType(event.target.value)}
        >
          {Object.entries(Types.T).map(([key, type]) => (
            <option key={key} value={key}>
              {type.label}
            </option>
          ))}
        </Select>
        <Field label="Occupation" {...text("role")} maxLength={60} />
      </div>
    </>
  );
}

function AboutForm(props) {
  const text = useText(props);
  return (
    <>
      <TextArea
        label="Your story, in a few lines"
        {...text("about")}
        maxLength={320}
        rows={5}
        hint="Up to 320 letters."
      />
      <Field
        label="Experience"
        {...text("experience")}
        maxLength={80}
        placeholder="8 years of coaching"
      />
      <Field
        label="Where you work"
        {...text("place")}
        maxLength={80}
        placeholder="Leeds, and online"
      />
      <Field label="Languages" {...text("languages")} maxLength={80} placeholder="English" />
    </>
  );
}

function LinesForm({ value, onChange, ...input }) {
  return (
    <TextArea
      {...input}
      defaultValue={value.join("\n")}
      onChange={(event) => onChange(toLines(event.target.value))}
    />
  );
}

function SessionsForm({ values, set }) {
  return (
    <>
      <fieldset className="two-way">
        <legend className="lab">Show them as</legend>
        {["grid", "list"].map((layout) => (
          <label key={layout}>
            <input
              type="radio"
              name="layout"
              checked={values.layout === layout}
              onChange={() => set({ layout })}
            />
            <span>{layout === "grid" ? "Grid" : "List"}</span>
          </label>
        ))}
      </fieldset>
      <p className="mute small" style={{ margin: "14px 0 20px" }}>
        To change a session, tap it on your profile.
      </p>
    </>
  );
}

function BrandForm({ values, set }) {
  return (
    <>
      <div className="lab">Colour</div>
      <div className="dots">
        {COLOURS.map((colour) => (
          <button
            key={colour}
            type="button"
            style={{ background: colour }}
            aria-label={`Use ${colour}`}
            aria-pressed={values.brand === colour}
            onClick={() => set({ brand: colour })}
          />
        ))}
        <label>
          Your own
          <input
            type="color"
            value={values.brand}
            onChange={(event) => set({ brand: event.target.value })}
          />
        </label>
      </div>
      <p className="lab">Logo</p>
      <ImageField
        kind="logo"
        label="Add a logo"
        value={values.logo}
        onChange={(logo) => set({ logo })}
      />
    </>
  );
}

function OfferForm({ values, set }) {
  const { offer } = values;
  const change = (patch) => set({ offer: { ...offer, ...patch } });
  return (
    <>
      <Switch
        label="Run an offer"
        checked={offer.on}
        onChange={(event) => change({ on: event.target.checked })}
      />
      <div className="pair">
        <Field
          label="Discount (%)"
          type="number"
          min={1}
          max={90}
          value={offer.percent || ""}
          onChange={(event) => change({ percent: +event.target.value })}
        />
        <Field
          label="Last day"
          type="date"
          value={offer.ends}
          onChange={(event) => change({ ends: event.target.value })}
        />
      </div>
      <p className="mute small" style={{ marginBottom: 16 }}>
        Your normal price comes back by itself. Don’t restart the same offer again and again: UK law
        bans countdowns that aren’t real.
      </p>
      <details className="more">
        <summary>Using payment links?</summary>
        <Field
          label="Stripe discount code"
          maxLength={40}
          value={offer.code}
          onChange={(event) => change({ code: event.target.value })}
          hint="Make the same discount in Stripe so the price matches there."
        />
      </details>
    </>
  );
}

function FooterForm(props) {
  const text = useText(props);
  return (
    <>
      <p className="mute small" style={{ marginBottom: 16 }}>
        The menu follows the parts you’ve switched on. Anything you leave empty here stays off the
        page.
      </p>
      <Field label="Email clients can write to" {...text("email")} type="email" maxLength={120} />
      <Field label="Instagram link" {...text("instagram")} {...URL_FIELD} />
      <Field label="Facebook link" {...text("facebook")} {...URL_FIELD} />
      <Field label="YouTube link" {...text("youtube")} {...URL_FIELD} />
      <Field
        label="Business address"
        {...text("address")}
        maxLength={160}
        hint="UK businesses selling online need to show one."
      />
      <Field label="Privacy policy link" {...text("privacy")} {...URL_FIELD} />
      <Field label="Terms link" {...text("terms")} {...URL_FIELD} />
    </>
  );
}

function ThanksForm(props) {
  const { values, set } = props;
  const text = useText(props);
  return (
    <>
      <Field label="What you say after they book" {...text("thanks")} maxLength={160} />
      <Switch
        label="Let people ask me on WhatsApp"
        checked={values.whatsapp}
        onChange={(event) => set({ whatsapp: event.target.checked })}
      />
      <p className="mute small" style={{ marginBottom: 12 }}>
        Uses the phone number in Settings.
      </p>
    </>
  );
}

function fieldsFor(part, props) {
  const { values, set } = props;
  switch (part) {
    case "top":
      return <TopForm {...props} />;
    case "about":
      return <AboutForm {...props} />;
    case "pains":
      return (
        <LinesForm
          label="What your clients are feeling"
          rows={9}
          hint="One on each line, up to 6. Use words they’d say themselves."
          value={values.pains}
          onChange={(pains) => set({ pains })}
        />
      );
    case "gains":
      return (
        <LinesForm
          label="What you’ll work on together"
          rows={7}
          hint="One on each line, up to 6. Only promise what you can do."
          value={values.gains}
          onChange={(gains) => set({ gains })}
        />
      );
    case "steps":
      return (
        <FaqFields
          value={values.steps}
          onChange={(steps) => set({ steps })}
          labels={["Step", "What happens"]}
          canAdd={false}
        />
      );
    case "faqs":
      return <FaqFields value={values.faqs} onChange={(faqs) => set({ faqs })} />;
    case "sessions":
      return <SessionsForm {...props} />;
    case "brand":
      return <BrandForm {...props} />;
    case "offer":
      return <OfferForm {...props} />;
    case "foot":
      return <FooterForm {...props} />;
    case "thanks":
      return <ThanksForm {...props} />;
  }
}

/** Tidies what was typed: empty questions go. */
function clean(patch) {
  const out = { ...patch };
  if (out.steps) out.steps = out.steps.filter((step) => step.q.trim());
  if (out.faqs) out.faqs = out.faqs.filter((faq) => faq.q.trim());
  return out;
}

export function PartPanel({ part }) {
  const { state, act, tell, setDraft } = useDashboard();
  const showProfile = useShowProfile();
  const [start] = useState(() => ({ ...Types.fill(state.page), name: state.account.name }));
  /** Only what was changed here is saved, so a new review can't be lost to an open form. */
  const [patch, setPatch] = useState({});

  function set(change) {
    const next = { ...patch, ...change };
    setPatch(next);
    setDraft({ page: clean(next), focus: { key: FOCUS[part] ?? part } });
  }

  return (
    <>
      <PanelTop title={TITLES[part]} />
      <SaveForm
        onSave={async () => {
          await act("savePage", pageWith(state, clean(patch)));
          showProfile(part === "top" ? undefined : "page");
          tell("Saved");
        }}
      >
        {fieldsFor(part, { values: { ...start, ...patch }, set })}
      </SaveForm>
    </>
  );
}
