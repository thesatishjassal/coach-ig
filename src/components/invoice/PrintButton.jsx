"use client";

export function PrintButton({ className }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      Save or print
    </button>
  );
}
