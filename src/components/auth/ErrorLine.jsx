import styles from "./AuthPage.module.css";

export const ErrorLine = ({ children }) =>
  children ? (
    <p className={styles.error} role="alert">
      {children}
    </p>
  ) : null;
