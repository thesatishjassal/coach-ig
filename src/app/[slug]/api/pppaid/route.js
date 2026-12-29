import { say } from "@/lib/domain/errors";
import { visitorRoute } from "@/server/booking-requests";
import { finishPaypal, withMeetingLink } from "@/server/payments";

export const POST = visitorRoute(
  async (coach, { id }) => {
    if (!/^[A-Z0-9]{8,30}$/.test(id || "")) throw say("That payment isn’t valid");
    return withMeetingLink(coach, await finishPaypal(coach, id));
  },
  { needs: "paypal" },
);
