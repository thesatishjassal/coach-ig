export function Field({ label, hint, ...input }) {
  return (
    <label className="f">
      <span>{label}</span>
      <input {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function TextArea({ label, hint, ...input }) {
  return (
    <label className="f">
      <span>{label}</span>
      <textarea {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Select({ label, hint, children, ...input }) {
  return (
    <label className="f">
      <span>{label}</span>
      <select {...input}>{children}</select>
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Switch({ label, className = "", ...input }) {
  return (
    <label className={`sw ${className}`}>
      <input type="checkbox" role="switch" {...input} />
      {label && <span>{label}</span>}
    </label>
  );
}
