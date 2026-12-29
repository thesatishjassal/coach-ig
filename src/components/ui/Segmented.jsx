export function Segmented({ value, options, onChange, full, label }) {
  return (
    <div className={full ? "seg full" : "seg"} role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
