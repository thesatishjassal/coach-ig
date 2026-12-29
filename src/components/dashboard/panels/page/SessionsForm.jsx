"use client";

export function SessionsForm({ values, set }) {
  return (
    <>
      <fieldset className="two-way">
        <legend className="lab">Show them as</legend>
        {["grid", "list"].map((layout) => (
          <label key={layout}>
            <input
              type="radio"
              name="layout"
              checked={values.layout === layout}
              onChange={() => set({ layout })}
            />
            <span>{layout === "grid" ? "Grid" : "List"}</span>
          </label>
        ))}
      </fieldset>
      <p className="mute small" style={{ margin: "14px 0 20px" }}>
        To change a session, tap it on your profile.
      </p>
    </>
  );
}
