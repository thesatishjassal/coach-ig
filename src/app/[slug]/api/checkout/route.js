import { visitorRoute } from "@/server/booking-requests";
import { startPayment } from "@/server/payments";

export const POST = visitorRoute((coach, payload) => startPayment(coach, "stripe", payload), {
  whileOpen: true,
  needs: "stripe",
});
