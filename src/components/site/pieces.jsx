import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { COMPANY, PLAN } from "@/lib/company";

export function PriceCard() {
  return (
    <div className="price">
      <p className="amount">
        <b>£{PLAN.price}</b> a month
      </p>
      <ul>
        {PLAN.includes.map((line) => (
          <li key={line}>
            <Icon name="tick" />
            {line}
          </li>
        ))}
      </ul>
      <Link className="btn" href="/register">
        Start free
      </Link>
      <p className="tiny">No card needed to set up.</p>
    </div>
  );
}

export function QuestionList({ list }) {
  return (
    <div className="questions">
      {list.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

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
