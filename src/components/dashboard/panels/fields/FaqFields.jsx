"use client";

import { useRef } from "react";
import { Field, TextArea } from "@/components/ui/Field";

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
