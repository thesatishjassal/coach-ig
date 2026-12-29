"use client";

import { useState } from "react";
import { NicheIcon } from "@/components/ui/NicheIcon";
import { isProtected, kindOf, NICHES } from "@/lib/domain/niches";
import { useAccount } from "../AccountProvider";
import { StepForm } from "./StepForm";

/** Tap a picture, then the job. It sets the starter wording of the coach's page. */
export function WorkStep({ onNext }) {
  const { type, role } = useAccount().account.page;
  /* nothing is chosen for them the first time */
  const [kind, setKind] = useState(role ? type : "");
  const [job, setJob] = useState(role);
  const roles = kindOf(kind)?.roles ?? [];

  function choose(next) {
    setKind(next);
    setJob(kindOf(next).roles[0]);
  }
  return (
    <>
      <h1>What do you do?</h1>
      <p className="lead">We’ll fill your page with words that fit. You can change them later.</p>
      <StepForm action="work" onNext={onNext}>
        {NICHES.map(({ group, kinds }) => (
          <fieldset key={group} className="niches">
            <legend>{group}</legend>
            {kinds.map(({ key, label }) => (
              <label key={key}>
                <input
                  type="radio"
                  name="type"
                  value={key}
                  checked={kind === key}
                  onChange={() => choose(key)}
                />
                <NicheIcon name={key} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ))}
        {roles.length > 0 && (
          <fieldset className="pick jobs">
            <legend>Which fits best?</legend>
            {roles.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name="role"
                  value={name}
                  checked={job === name}
                  onChange={() => setJob(name)}
                />
                {name}
              </label>
            ))}
          </fieldset>
        )}
        {isProtected(job) && (
          <p className="soft">
            This title is protected by law. You need to be registered with the HCPC to use it.
          </p>
        )}
      </StepForm>
    </>
  );
}
