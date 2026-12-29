import { route } from "@/server/http";
import { firstCoach, receiveEvent } from "@/server/webhooks";

export const POST = route((request) => receiveEvent(firstCoach(), request));
