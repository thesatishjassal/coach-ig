import { LegalPage } from "@/components/site/LegalPage";
import { PLAN } from "@/lib/company";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <h2>What Falcoon does</h2>
      <p>
        Falcoon gives coaches a booking page and the tools to run it. We are not a party to the
        sessions. The agreement for a session is between the coach and their client.
      </p>
      <h2>Your account</h2>
      <p>
        Give us correct details and keep your password private. You’re responsible for what happens
        in your account.
      </p>
      <h2>Your page</h2>
      <p>
        We check each page before it goes live. What you say on it must be true, including your
        qualifications, prices, offers and reviews. We can pause a page that misleads people, breaks
        the law or puts someone at risk.
      </p>
      <h2>Price</h2>
      <p>
        Setup is free. Once your page is live, Falcoon costs £{PLAN.price} a month, or £
        {PLAN.yearly} a year. We’ll tell you before the price changes. Stop when you like: you won’t
        be charged again.
      </p>
      <h2>Payments from clients</h2>
      <p>
        Clients pay into your own Stripe or PayPal account, under that company’s terms. We don’t
        hold the money or take a share. Refunds, tax and invoices for your sessions are your
        responsibility.
      </p>
      <h2>Your clients’ details</h2>
      <p>
        Use them only to run your sessions, and follow data protection law. The details are yours:
        we look after them for you.
      </p>
      <h2>If something goes wrong</h2>
      <p>
        We work to keep Falcoon running, but can’t promise it will never stop. We’re not responsible
        for income you lose because of that. Nothing here limits rights the law gives you.
      </p>
      <h2>The law that applies</h2>
      <p>These terms follow the law of England and Wales.</p>
    </LegalPage>
  );
}
