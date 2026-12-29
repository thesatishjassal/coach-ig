import { route } from "@/server/http";
import { coachOf } from "@/server/session";
import { receiveStripe } from "@/server/webhooks";

export const POST = route(async (request, { slug }) =>
  receiveStripe((await coachOf(slug)).coach, request),
);
