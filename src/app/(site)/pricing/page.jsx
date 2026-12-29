import { PriceCard } from "@/components/site/PriceCard";
import { QuestionList } from "@/components/site/QuestionList";
import { QUESTIONS } from "@/lib/company";

export const metadata = { title: "Pricing", description: "One plan with everything in it." };

export default function PricingPage() {
  return (
    <>
      <section className="wrap center">
        <h1>One plan. Everything in it.</h1>
        <p className="lead">Free to set up. Pay once your page is live.</p>
        <PriceCard />
      </section>
      <section className="wrap narrow">
        <h2>Questions</h2>
        <QuestionList list={QUESTIONS} />
      </section>
    </>
  );
}
