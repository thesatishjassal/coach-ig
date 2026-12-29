"use client";

import { Field, Select } from "@/components/ui/Field";
import * as Types from "@/lib/domain/page-content";
import { ImageField } from "../fields/ImageField";
import { useText } from "./use-text";

export function TopForm(props) {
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
