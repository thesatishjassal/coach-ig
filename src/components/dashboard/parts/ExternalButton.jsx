"use client";

/** A link that leaves the dashboard, in its own tab. Nothing when there's no address. */
export function ExternalButton({ href, className = "", children }) {
  if (!href) return null;
  return (
    <a className={`btn ${className}`} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
