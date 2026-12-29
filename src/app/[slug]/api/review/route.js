import { visitorRoute } from "@/server/booking-requests";

export const POST = visitorRoute(
  async (coach, payload) => coach.change("event.review", payload).result,
);
