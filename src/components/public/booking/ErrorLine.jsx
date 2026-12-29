"use client";

export const ErrorLine = ({ children }) =>
  children ? (
    <p className="er" role="alert">
      {children}
    </p>
  ) : null;
