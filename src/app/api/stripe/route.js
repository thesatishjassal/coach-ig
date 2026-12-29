import { route } from "@/server/http";
import { firstCoach, receiveStripe } from "@/server/webhooks";

export const POST = route((request) => receiveStripe(firstCoach(), request));
