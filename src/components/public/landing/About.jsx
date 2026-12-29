"use client";

import { firstName } from "@/lib/text";
import { Face } from "../parts/Face";
import { Section } from "./Section";

export function About({ view }) {
  const { page } = view;
  const facts = [
    page.experience,
    page.place,
    page.languages && `Speaks ${page.languages}`,
    ...(view.pro ?? []),
  ].filter(Boolean);
  return (
    <Section id="about" className="me">
      <div className="mebox">
        <Face />
        <div>
          <h2>Hi, I’m {firstName(view.name)}</h2>
          <p className="bio">{page.about}</p>
          {facts.length > 0 && (
            <ul className="facts2">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Section>
  );
}
