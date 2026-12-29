"use client";

import { ImageField } from "../fields/ImageField";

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

export function BrandForm({ values, set }) {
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
