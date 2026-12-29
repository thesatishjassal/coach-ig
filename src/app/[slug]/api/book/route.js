import { visitorRoute } from "@/server/booking-requests";
import { withMeetingLink } from "@/server/payments";

export const POST = visitorRoute(
  async (coach, payload) => withMeetingLink(coach, coach.change("event.book", payload).result),
  { whileOpen: true },
);
