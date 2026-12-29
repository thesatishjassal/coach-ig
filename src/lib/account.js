export const ACCOUNT_LINKS = ["stripe", "paypal", "google", "zoom", "mail", "whatsapp", "make"];

export const CONNECTIONS = {
  stripe: { title: "Stripe", about: "Cards, Apple Pay and Google Pay", logo: "stripe", long: true },
  paypal: { title: "PayPal", about: "A PayPal button next to the card", logo: "paypal" },
  google: { title: "Google Meet", about: "Meet links, your calendar and Gmail", logo: "meet" },
  zoom: { title: "Zoom", about: "A Zoom link for every booking", logo: "zoom" },
  mail: {
    title: "Email",
    about: "Confirmations and reminders, sent for you",
    logo: "gmail",
    tap: true,
  },
  whatsapp: {
    title: "WhatsApp",
    about: "Reminders to clients who say yes",
    logo: "whatsapp",
    tap: true,
  },
};

/** The dashboard screen each connection belongs to. */
const SCREENS = {
  stripe: "payments",
  paypal: "payments",
  google: "meetings",
  zoom: "meetings",
  mail: "automations",
  whatsapp: "automations",
};
export const screenFor = (name) => (Object.hasOwn(SCREENS, name) ? SCREENS[name] : "settings");

export const isAccountLink = (name) => typeof name === "string" && Object.hasOwn(CONNECTIONS, name);

/** What to say when a coach comes back from connecting an account. */
export function connectMessage(result, links) {
  if (result.problem) return String(result.problem).slice(0, 300);
  if (!isAccountLink(result.connected) || !links[result.connected].on) return "";
  const { title, tap } = CONNECTIONS[result.connected];
  return `${title} is ${tap ? "on" : "connected"}`;
}

/** The setup step they left to connect it: how to meet, or how to get paid. */
export function setupStep({ connected, from }) {
  const name = connected ?? from;
  if (!name) return 0;
  return name === "google" || name === "zoom" ? 4 : 3;
}
