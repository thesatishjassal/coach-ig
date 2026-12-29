import { say } from "@/lib/domain/errors";
import { visitorRoute } from "@/server/booking-requests";
import { finishStripe, withMeetingLink } from "@/server/payments";

/** The card went through: ask Stripe, then book it. */
export const POST = visitorRoute(
  async (coach, { id }) => {
    if (!/^pi_\w+$/.test(id || "")) throw say("That payment link isn’t valid");
    const booked = await finishStripe(
      coach,
      await coach.integrations.stripe("GET", `payment_intents/${id}`),
    );
    if (!booked) throw say("That payment isn’t for this page");
    return withMeetingLink(coach, booked);
  },
  { needs: "stripe" },
);
