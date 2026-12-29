"use client";

import { useState } from "react";
import styles from "./AuthPage.module.css";

export function PasswordField({ isNew, disabled }) {
  const [shown, setShown] = useState(false);
  const label = isNew ? "Password (8 characters or more)" : "Password";
  return (
    <span className={styles.password}>
      <input
        aria-label={label}
        autoComplete={isNew ? "new-password" : "current-password"}
        disabled={disabled}
        minLength={isNew ? 8 : undefined}
        name="password"
        placeholder={label}
        required
        type={shown ? "text" : "password"}
      />
      <button
        aria-label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        type="button"
      >
        {shown ? "Hide" : "Show"}
      </button>
    </span>
  );
}
