/** Falcoon's own details, shown on the website and in the legal pages. Fill these in before going live. */
export const COMPANY = {
  name: "Falcoon",
  /** Registered company name, number and address. UK law asks for these on a business website. */
  legalName: "",
  number: "",
  address: "",
  /** Your VAT number, once you are registered. Receipts and the plan page then show the VAT. */
  vatNo: "",
  /** Where coaches write for help. The contact box shows once this is filled in. */
  email: "",
  /** When the terms and privacy pages last changed. */
  legalDate: "29 December 2026",
};

/** What a coach pays. The website and the Plan screen both read this. */
export const PLAN = {
  name: "Falcoon",
  price: 99,
  /** For a whole year at once: two months free. */
  yearly: 990,
  /** True once a payment company really charges coaches. Until then the screens say no money is taken. */
  charging: false,
  includes: [
    "Your own booking page",
    "Unlimited sessions and clients",
    "Card and PayPal payments, straight to you",
    "Google Meet and Zoom links",
    "Email and WhatsApp reminders",
    "Invoices, refunds and a sales report",
  ],
};

export const QUESTIONS = [
  {
    q: "Do I need a website?",
    a: "No. Falcoon gives you a page with your photo, sessions, prices and free times. Share the link anywhere.",
  },
  {
    q: "When do I start paying?",
    a: `When your page goes live. Setting it up is free. After that it’s £${PLAN.price} a month, or £${PLAN.yearly} a year.`,
  },
  {
    q: "Do you take a cut of my bookings?",
    a: "No. Clients pay into your own Stripe or PayPal account. Only their usual card fees apply.",
  },
  {
    q: "How long does setup take?",
    a: "Five short steps: what you do, about you, your first session, how you get paid and how you meet. Then we check your page and switch it on.",
  },
  {
    q: "Do my clients need an account?",
    a: "No. They pick a time, add their name and email, and pay.",
  },
];

export const HELP = [
  {
    q: "Why can’t clients book yet?",
    a: "Your page opens once you’ve finished setup and Falcoon has checked it. Your dashboard tells you which one is left.",
  },
  {
    q: "How do I change my prices or sessions?",
    a: "Open My page and tap a session. Changes show on your page as soon as you save.",
  },
  {
    q: "How do I set my working hours?",
    a: "Open Settings, then Working hours. For holidays, use Time off just below it.",
  },
  {
    q: "How do I refund a client?",
    a: "Open the booking and choose Refund. If they paid by card or PayPal through your page, the money goes back the same way.",
  },
  {
    q: "How do I change or cancel my plan?",
    a: "Open Settings, then Plan and billing. You can switch between monthly and yearly, or cancel, in a few taps.",
  },
  {
    q: "I forgot my password",
    a: "On the log in page, choose Forgot password. We’ll email you a link that works for an hour.",
  },
];
