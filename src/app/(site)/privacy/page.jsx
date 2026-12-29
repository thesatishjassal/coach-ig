import { LegalPage } from "@/components/site/LegalPage";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <h2>If you’re a coach</h2>
      <p>
        We keep your name, email, page, sessions, bookings and invoices so your account works. Your
        password is stored scrambled, and we can’t read it.
      </p>
      <h2>If you book a session</h2>
      <p>
        Your coach gets your name, email, phone number if you add it, and your booking. Your coach
        decides how those details are used. We store them on the coach’s behalf.
      </p>
      <h2>Who else is involved</h2>
      <p>Only the services a coach connects, and only for what they do:</p>
      <ul>
        <li>Stripe and PayPal take payments. We never see full card numbers.</li>
        <li>Google and Zoom create meeting links and calendar events.</li>
        <li>Google or our email provider sends confirmations and reminders.</li>
        <li>WhatsApp sends reminders to clients who ticked the box.</li>
        <li>Make.com passes bookings to a coach’s other tools.</li>
      </ul>
      <p>We don’t sell anyone’s details.</p>
      <h2>Cookies</h2>
      <p>
        We use cookies only to keep coaches signed in. Visits to a coach’s page are counted without
        cookies, and nothing about the visitor is kept.
      </p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your details. Clients should ask their coach first.
        {COMPANY.email && (
          <>
            {" "}
            Coaches can write to <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
          </>
        )}{" "}
        You can also complain to the Information Commissioner’s Office at{" "}
        <a href="https://ico.org.uk">ico.org.uk</a>.
      </p>
    </LegalPage>
  );
}
