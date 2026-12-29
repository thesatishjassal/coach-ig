"use client";

import { firstName, mailLink, whatsappLink } from "@/lib/text";
import { nameOf } from "../admin-view";
import { useAdmin } from "../AdminProvider";

export const TOLD = {
  approve: {
    title: "is approved",
    words:
      "you’re approved. Next we’ll book a short call to plan your page. Which day this week suits you?",
  },
  golive: { title: "is live", words: "your page is live and ready to take bookings." },
  on: { title: "is back on", words: "your page is back on and taking bookings again." },
};

/** After a decision, offers to tell the coach from your own WhatsApp or email. */
export function TellCoach({ coach, words }) {
  const { closePanel } = useAdmin();
  const text = `Hi ${firstName(nameOf(coach))}, ${words}\n\nFalcoon`;
  const whatsapp = whatsappLink(coach.phone, text);
  const email = mailLink(coach.email, "Your Falcoon page", text);
  return (
    <>
      <p className="ask" style={{ whiteSpace: "pre-line", margin: "0 0 16px" }}>
        {text}
      </p>
      <div className="acts">
        {whatsapp && (
          <a className="btn main" href={whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        )}
        {email && (
          <a className="btn" href={email}>
            Email
          </a>
        )}
        <button type="button" className="btn wide" onClick={closePanel}>
          Not now
        </button>
      </div>
    </>
  );
}
