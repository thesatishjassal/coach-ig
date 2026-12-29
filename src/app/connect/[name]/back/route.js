import { redirect } from "next/navigation";
import { isExpected, messageOf } from "@/lib/domain/errors";
import { route } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { currentUser } from "@/server/session";
import { afterConnecting } from "@/server/setup";

/** The brand sends the coach back here after they've signed in there. The cookie says which coach it is. */
export const GET = route(async (request, { name }) => {
  const user = await currentUser();
  const coach = user && getRuntime().byId(user.coach);
  if (!coach) redirect("/login");
  let problem = "";
  try {
    await coach.integrations.signedIn(name, request.nextUrl.searchParams);
    coach.soon();
  } catch (error) {
    if (!isExpected(error)) console.error(messageOf(error));
    problem = isExpected(error) ? error.message : "That didn’t connect. Please try again.";
  }
  redirect(afterConnecting(coach, name, problem));
});
