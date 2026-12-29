"use client";

/** Two or three big buttons, one of them chosen. */
export function Choice({ label, name, options, value, onChange }) {
  return (
    <fieldset className="two-way tax choice">
      <legend className="lab">{label}</legend>
      {options.map(([key, text]) => (
        <label key={key}>
          <input
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
          />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}
