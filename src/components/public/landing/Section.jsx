"use client";

export function Section({ id, className, children }) {
  return (
    <section id={id} className={className}>
      <div className="w">{children}</div>
    </section>
  );
}
