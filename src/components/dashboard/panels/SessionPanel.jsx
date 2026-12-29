"use client";

import { useState } from "react";
import { Field, Switch, TextArea } from "@/components/ui/Field";
import { copyText } from "@/lib/browser";
import * as Store from "@/lib/domain/booking";
import { useDashboard } from "../DashboardProvider";
import { servicesWith } from "../page-draft";
import { PanelTop } from "../parts/PanelTop";
import { SaveForm } from "../parts/SaveForm";
import { FaqFields } from "./fields/FaqFields";
import { ImageField } from "./fields/ImageField";
import { toLines, URL_FIELD } from "./fields/text";
import { SessionTags } from "./SessionTags";
import { useShowProfile } from "./fields/use-show-profile";

const NEW = { id: "", name: "", minutes: 60, price: 0, on: true, includes: [], faqs: [] };

/** One session: what it is, what it costs and what the client gets. */
export function SessionPanel({ id }) {
  const { state, view, act, run, tell, setDraft, closePanel } = useDashboard();
  const showProfile = useShowProfile();
  const saved = Store.byId(state.services, id);
  const [value, setValue] = useState(saved ?? NEW);
  /* numbers are kept as typed, so a box can be empty for a moment */
  const [price, setPrice] = useState(saved?.price ? String(saved.price) : "");
  const [minutes, setMinutes] = useState(String(value.minutes));
  const [free, setFree] = useState(!!saved && !saved.price);
  const [deleting, setDeleting] = useState(false);

  function set(change) {
    const next = { ...value, ...change };
    setValue(next);
    setDraft({ service: next, focus: { id: id || "new" } });
  }
  const text = (name) => ({
    name,
    value: value[name] ?? "",
    onChange: (event) => set({ [name]: event.target.value }),
  });
  const saveAll = (services, said) =>
    run(async () => {
      await act("saveServices", { services });
      closePanel();
      tell(said);
    });

  if (id && !saved) return <PanelTop title="That session no longer exists" />;
  return (
    <>
      <PanelTop title={saved ? saved.name : "New session"} />
      <SaveForm
        onSave={async () => {
          const faqs = value.faqs?.filter((faq) => faq.q.trim());
          await act("saveServices", { services: servicesWith(state.services, { ...value, faqs }) });
          showProfile("sessions");
          tell("Saved");
        }}
      >
        <ImageField
          kind="image"
          label="Photo"
          value={value.image ?? ""}
          onChange={(image) => set({ image })}
        />
        <Field
          label="Name"
          {...text("name")}
          required
          maxLength={80}
          placeholder="First consultation"
        />
        <SessionTags
          value={value}
          free={free}
          onFree={(next) => {
            setFree(next);
            set({ price: next ? 0 : +price });
          }}
          onChange={set}
        >
          <div className="pair">
            {!free && (
              <Field
                label="Price (£)"
                type="number"
                min={0.01}
                step="0.01"
                required
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  set({ price: +event.target.value });
                }}
              />
            )}
            <Field
              label="Minutes"
              type="number"
              min={5}
              max={480}
              required
              value={minutes}
              onChange={(event) => {
                setMinutes(event.target.value);
                set({ minutes: +event.target.value });
              }}
            />
          </div>
        </SessionTags>
        <Field
          label="Who is it for?"
          {...text("summary")}
          maxLength={140}
          placeholder="You’re tired of starting again every Monday."
          hint="One line, in their words. It’s the first thing they read."
        />
        <TextArea label="What happens" {...text("detail")} maxLength={800} />
        <TextArea
          label="What they get"
          defaultValue={value.includes?.join("\n")}
          onChange={(event) => set({ includes: toLines(event.target.value) })}
          hint="One on each line."
        />
        <details className="more">
          <summary>Video, questions and payment link</summary>
          <Field
            label="Intro video"
            {...text("video")}
            {...URL_FIELD}
            hint="YouTube, Vimeo or a direct .mp4 link."
          />
          <p className="lab">Questions about this session</p>
          <FaqFields value={value.faqs ?? []} onChange={(faqs) => set({ faqs })} />
          <Field
            label="Payment link"
            {...text("payLink")}
            {...URL_FIELD}
            hint="Only needed if card payments aren’t set up."
          />
        </details>
        <Switch
          label="Show on my page"
          checked={value.on}
          onChange={(event) => set({ on: event.target.checked })}
        />
      </SaveForm>

      {saved && (
        <div className="under">
          <button
            type="button"
            className="text"
            onClick={() => copyText(view.absolute(view.pagePath(saved.id)), tell)}
          >
            Copy link to this session
          </button>
          {state.services[0] !== saved && (
            <button
              type="button"
              className="text"
              onClick={() =>
                saveAll([saved, ...state.services.filter((s) => s !== saved)], "It shows first now")
              }
            >
              Show it first
            </button>
          )}
          {state.services.length > 1 &&
            (deleting ? (
              <div className="ask">
                <p>Delete this session? Bookings you already have stay in your calendar.</p>
                <div className="row">
                  <button
                    type="button"
                    className="btn bad"
                    autoFocus
                    onClick={() =>
                      saveAll(
                        state.services.filter((s) => s.id !== saved.id),
                        "Session deleted",
                      )
                    }
                  >
                    Yes, delete it
                  </button>
                  <button type="button" className="btn" onClick={() => setDeleting(false)}>
                    Keep it
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="text badt" onClick={() => setDeleting(true)}>
                Delete session
              </button>
            ))}
        </div>
      )}
    </>
  );
}
