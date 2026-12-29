"use client";

/** A plain text box for one of the page's settings. */
export function useText({ values, set }) {
  return (name) => ({
    name,
    value: values[name],
    onChange: (event) => set({ [name]: event.target.value }),
  });
}
