import { route } from "@/server/http";
import { coachOf } from "@/server/session";
import { receiveEvent } from "@/server/webhooks";

export const POST = route(async (request, { slug }) =>
  receiveEvent((await coachOf(slug)).coach, request),
);
