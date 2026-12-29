import { visitorRoute } from "@/server/booking-requests";

/** Keeps a time for 10 minutes while the client fills in their details. */
export const POST = visitorRoute(
  async (coach, payload) => {
    const { result } = coach.change("event.hold", payload);
    coach.countStart(payload.token);
    return result;
  },
  { whileOpen: true },
);
