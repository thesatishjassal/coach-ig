import { NextResponse } from "next/server";
import { BARE_ADDRESS } from "@/lib/bare-address";

/**
 * Marks a coach's bare address, such as /hannah-whitlock. The coach sees their dashboard there, and
 * anyone else is sent to the public page instead of the login. Access itself is checked in server/session.js.
 */
export function proxy(request) {
  const headers = new Headers(request.headers);
  headers.set(BARE_ADDRESS, "1");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/:slug" };
