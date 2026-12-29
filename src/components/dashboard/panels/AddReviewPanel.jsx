"use client";

import { useState } from "react";
import { Field, Select, TextArea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import * as Types from "@/lib/domain/page-content";
import { useDashboard } from "../DashboardProvider";
import { pageWith } from "../page-draft";
import { PanelTop } from "../parts/PanelTop";
import { SaveForm } from "../parts/SaveForm";
import { URL_FIELD } from "./fields/text";

const KINDS = [
  ["words", "Words"],
  ["video", "Video"],
];

/** A review the coach already has from a client: words or a video, and stars. */
export function AddReviewPanel({ id }) {
  const { state, act, closePanel, tell, run } = useDashboard();
  const { reviews } = Types.fill(state.page);
  const old = id ? reviews.find((review) => review.id === id) : undefined;
  const [kind, setKind] = useState(old?.video ? "video" : "words");
  const save = (next) => act("savePage", pageWith(state, { reviews: next }));

  async function submit(data) {
    const given = Object.fromEntries(data);
    const review = {
      ...old,
      id: old?.id ?? "",
      name: given.name,
      stars: +given.stars,
      words: given.words ?? "",
      video: given.video ?? "",
      serviceId: given.serviceId,
    };
    await save(old ? reviews.map((x) => (x.id === id ? review : x)) : [review, ...reviews]);
    closePanel();
    tell(old ? "Saved" : "Review added to your page");
  }

  return (
    <>
      <PanelTop title={old ? "Edit review" : "Add a review"} />
      <SaveForm
        onSave={submit}
        submit={old ? "Save" : "Add review"}
        extra={
          old && (
            <button
              type="button"
              className="btn bad"
              onClick={() =>
                run(async () => {
                  await save(reviews.filter((review) => review.id !== id));
                  closePanel();
                  tell("Review removed");
                })
              }
            >
              Remove
            </button>
          )
        }
      >
        <fieldset className="pick5">
          <legend className="lab">Stars</legend>
          <span>
            {/* highest first: the styles light up every star before the chosen one */}
            {[5, 4, 3, 2, 1].map((stars) => (
              <label key={stars}>
                <Icon name="star" />
                <input
                  type="radio"
                  name="stars"
                  value={stars}
                  required
                  defaultChecked={old?.stars === stars}
                  aria-label={stars === 1 ? "1 star" : `${stars} stars`}
                />
              </label>
            ))}
          </span>
        </fieldset>
        <Field
          label="Client’s name"
          name="name"
          required
          maxLength={60}
          defaultValue={old?.name}
          autoComplete="off"
        />
        <div className="f">
          <Segmented value={kind} options={KINDS} onChange={setKind} />
        </div>
        {/* both stay in the form, so switching between them never loses anything */}
        <div hidden={kind !== "video"}>
          <Field
            label="Video link"
            name="video"
            {...URL_FIELD}
            required={kind === "video"}
            defaultValue={old?.video}
            hint="From YouTube or Vimeo. Set it to unlisted if you like."
          />
        </div>
        <TextArea
          label={kind === "video" ? "A line from the video (optional)" : "What they said"}
          name="words"
          rows={3}
          maxLength={400}
          required={kind === "words"}
          defaultValue={old?.words}
        />
        <Select label="Which session?" name="serviceId" defaultValue={old?.serviceId ?? ""}>
          <option value="">Not sure</option>
          {state.services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </Select>
        <label className="tickbox">
          <input type="checkbox" required defaultChecked={!!old} />
          <span>A real client said this, and they’re happy for me to show it.</span>
        </label>
        <p className="mute small">
          Avoid reviews that say you cured or treated something, unless you can prove it. UK
          advertising rules apply to reviews too.
        </p>
      </SaveForm>
    </>
  );
}
