"use client";

import { Field } from "@/components/ui/Field";
import { URL_FIELD } from "../fields/text";
import { useText } from "./use-text";

export function FooterForm(props) {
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
