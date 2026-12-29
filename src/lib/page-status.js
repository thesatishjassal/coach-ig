/** What Falcoon reads on a page it looks at before clients can. */
export const FOUNDER_NOTICE = {
  title: "This page isn’t open to clients.",
  text: "You’re seeing it as the founder.",
  link: ["/admin/approvals", "Go to approvals"],
};

/** Why a coach's page isn't taking bookings, in words the coach can act on. Null when it's open. */
export function pageNotice({ status, published }) {
  if (status === "off")
    return {
      title: "Falcoon has paused your page.",
      text: "New clients can’t book. Sessions already booked still go ahead. Contact Falcoon to switch it back on.",
    };
  if (status === "declined")
    return {
      title: "Your page wasn’t approved.",
      text: "Contact Falcoon to find out what to change.",
    };
  if (!published)
    return status === "live"
      ? {
          title: "Your page is switched off.",
          text: "Clients can’t see it or book.",
          link: ["profile", "Switch it on in My page"],
        }
      : {
          title: "Your page isn’t finished.",
          text: "Clients can’t book yet.",
          link: ["setup", "Finish setup"],
        };
  if (status !== "live")
    return {
      title: "Falcoon is checking your page.",
      text: "Clients can book as soon as it’s approved.",
    };
  return null;
}
