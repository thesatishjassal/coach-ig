import { COMPANY } from "@/lib/company";

export function LegalPage({ title, children }) {
  return (
    <article className="wrap narrow legal">
      <h1>{title}</h1>
      <p className="lead">
        For {COMPANY.name}. Last changed {COMPANY.legalDate}.
      </p>
      {children}
    </article>
  );
}
