import Link from "next/link";
import { FalcoonLogo } from "@/components/ui/FalcoonLogo";
import { SiteNav } from "./SiteNav";

export function SiteHeader() {
  return (
    <header className="bar">
      <div>
        <Link className="mark" href="/">
          <FalcoonLogo />
        </Link>
        <SiteNav />
        <div className="enter">
          <Link href="/login">Log in</Link>
          <Link className="btn small" href="/register">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
