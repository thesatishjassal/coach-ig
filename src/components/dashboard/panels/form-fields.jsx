"use client";

/** Form pieces shared by the page and session panels. Each one hands back its whole new value. */
import { usePathname, useRouter } from "next/navigation";
import { useRef } from "react";
import { Field, TextArea } from "@/components/ui/Field";
import { Picture } from "@/components/ui/Picture";
import { LOGO, PHOTO, shrinkImage } from "@/lib/images";
import { useDashboard } from "../DashboardProvider";

export const URL_FIELD = { type: "url", placeholder: "https://" };

export const toLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export function ImageField({ kind, label, value, onChange }) {
  const { run } = useDashboard();
  return (
    <div className="shot">
      {value && <Picture className={kind} src={value} alt="" />}
      <div>
        <label className="btn">
          {label}
          <input
            className="vh"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const input = event.target;
              const file = input.files?.[0];
              if (!file) return;
              void run(async () => {
                onChange(await shrinkImage(file, kind === "logo" ? LOGO : PHOTO));
              }).finally(() => {
                /* so the same file can be chosen again */
                input.value = "";
              });
            }}
          />
        </label>
        {value && (
          <button type="button" className="text" onClick={() => onChange("")}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export function FaqFields({ value, onChange, labels = ["Question", "Answer"], canAdd = true }) {
  const added = useRef(false);
  const set = (index, patch) =>
    onChange(value.map((faq, i) => (i === index ? { ...faq, ...patch } : faq)));
  return (
    <>
      <div>
        {value.map((faq, index) => (
          <div className="item" key={index}>
            <Field
              label={labels[0]}
              maxLength={120}
              value={faq.q}
              ref={(input) => {
                if (input && added.current && index === value.length - 1) {
                  added.current = false;
                  input.focus();
                }
              }}
              onChange={(event) => set(index, { q: event.target.value })}
            />
            <TextArea
              label={labels[1]}
              rows={2}
              maxLength={600}
              value={faq.a}
              onChange={(event) => set(index, { a: event.target.value })}
            />
            <button
              type="button"
              className="text"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      {canAdd && (
        <button
          type="button"
          className="text"
          onClick={() => {
            added.current = true;
            onChange([...value, { q: "", a: "" }]);
          }}
        >
          Add a question
        </button>
      )}
    </>
  );
}

/** After saving something about the page, show the profile with the right tab open. */
export function useShowProfile() {
  const { slug, closePanel } = useDashboard();
  const pathname = usePathname();
  const router = useRouter();
  return (tab) => {
    const profile = `/${slug}/profile`;
    const url = tab ? `${profile}?tab=${tab}` : profile;
    closePanel();
    if (pathname !== profile) router.push(url);
    else if (tab) window.history.replaceState(null, "", url);
  };
}
