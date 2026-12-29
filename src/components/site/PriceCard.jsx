import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PLAN } from "@/lib/company";

export function PriceCard() {
  return (
    <div className="price">
      <p className="amount">
        <b>£{PLAN.price}</b> a month
      </p>
      <p className="tiny">Or £{PLAN.yearly} a year, which is two months free.</p>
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
