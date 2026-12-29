"use client";

import { useState } from "react";
import * as Types from "@/lib/domain/page-content";
import { FOCUS, useDashboard } from "../../DashboardProvider";
import { pageWith } from "../../page-draft";
import { PanelTop } from "../../parts/PanelTop";
import { SaveForm } from "../../parts/SaveForm";
import { FaqFields } from "../fields/FaqFields";
import { useShowProfile } from "../fields/use-show-profile";
import { AboutForm } from "./AboutForm";
import { BrandForm } from "./BrandForm";
import { FooterForm } from "./FooterForm";
import { LinesForm } from "./LinesForm";
import { OfferForm } from "./OfferForm";
import { SessionsForm } from "./SessionsForm";
import { ThanksForm } from "./ThanksForm";
import { TopForm } from "./TopForm";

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
