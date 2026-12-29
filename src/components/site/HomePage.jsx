import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { NicheIcon } from "@/components/ui/NicheIcon";
import { NICHES } from "@/lib/domain/niches";
import { QUESTIONS } from "@/lib/company";
import { PriceCard } from "./PriceCard";
import { QuestionList } from "./QuestionList";

const STEPS = [
  ["Set up your page", "Add your photo, a session and a price."],
  ["Share your link", "Put it in your Instagram bio or send it on WhatsApp."],
  ["Get booked and paid", "Clients pick a time and pay. You get a notification."],
];

const FEATURES = [
  ["calendar", "Your free times", "Set your hours once. Nobody can book the same time twice."],
  ["payment", "Paid up front", "By card or PayPal, straight into your own account."],
  ["links", "Meeting links", "A new Google Meet or Zoom link for every booking."],
  ["notifications", "Reminders", "Sent a day and an hour before, by email or WhatsApp."],
  ["invoice", "Invoices", "Made for every payment and refund."],
  ["review", "Reviews", "Clients get a link after the session. You choose what shows."],
];

export function HomePage() {
  return (
    <>
      <section className="wrap hero">
        <div>
          <h1>Get booked without a website.</h1>
          <p className="lead">
            For UK coaches and therapists who sell sessions online. Clients pick a time, pay and get
            the link.
          </p>
          <div className="go">
            <Link className="btn big" href="/register">
              Start free
            </Link>
            <Link className="quiet" href="/pricing">
              See the price
            </Link>
          </div>
        </div>
        <div className="show">
          <Image
            className="person"
            src="/photos/online-session.jpg"
            alt="A woman smiling at her laptop during an online session"
            width={1400}
            height={2100}
            sizes="(max-width: 860px) 90vw, 460px"
            preload
          />
          <Image
            className="phone"
            src="/photos/booking-page.jpg"
            alt="A sample coach’s booking page on a phone"
            width={780}
            height={1560}
            sizes="220px"
          />
        </div>
      </section>

      <section className="wrap" id="who">
        <h2>Made for what you do</h2>
        {NICHES.map(({ group, kinds }) => (
          <div key={group} className="who">
            <h3>{group}</h3>
            <ul>
              {kinds.map(({ key, label, roles }) => (
                <li key={key}>
                  <NicheIcon name={key} size={52} />
                  <b>{label}</b>
                  <p>{roles.join(", ")}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="wrap" id="how-it-works">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="tint" id="features">
        <div className="wrap">
          <h2>Everything after “I’d like to book”</h2>
          <ul className="features">
            {FEATURES.map(([icon, title, text]) => (
              <li key={title}>
                <Icon name={icon} />
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Image
            className="screen"
            src="/photos/dashboard-home.png"
            alt="The dashboard with today’s sessions, money this month and what needs doing. Sample data."
            width={1280}
            height={800}
            sizes="(max-width: 1040px) 92vw, 1000px"
          />
        </div>
      </section>

      <section className="wrap split">
        <div>
          <h2>One simple price</h2>
          <p className="lead">We never take a share of your bookings.</p>
          <PriceCard />
        </div>
        <div>
          <h2>Questions</h2>
          <QuestionList list={QUESTIONS} />
        </div>
      </section>
    </>
  );
}
