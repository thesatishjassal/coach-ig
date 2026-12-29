"use client";

export function AdminHead({ title, children }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      <div className="row">{children}</div>
    </div>
  );
}
