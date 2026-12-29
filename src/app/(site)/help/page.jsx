import { QuestionList } from "@/components/site/QuestionList";
import { COMPANY, HELP } from "@/lib/company";

export const metadata = { title: "Help", description: "Short answers for coaches using Falcoon." };

export default function HelpPage() {
  return (
    <section className="wrap narrow">
      <h1>Help</h1>
      <QuestionList list={HELP} />
      {COMPANY.email && (
        <div className="contact">
          <div>
            <h2>Still stuck?</h2>
            <p>Write to us and we’ll sort it out.</p>
          </div>
          <a className="btn" href={`mailto:${COMPANY.email}`}>
            Email us
          </a>
        </div>
      )}
      <p className="aside">
        Booked a session and need to change it? Reply to your confirmation, or contact your coach.
      </p>
    </section>
  );
}
