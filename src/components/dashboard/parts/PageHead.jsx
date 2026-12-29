"use client";

export function PageHead({ title, children }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      {children && <div className="row">{children}</div>}
    </div>
  );
}
