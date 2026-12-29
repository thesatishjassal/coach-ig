import { redirect } from "next/navigation";
import { isExpected, messageOf } from "@/lib/domain/errors";
import { DEMO } from "@/server/config";
import { HttpError, route } from "@/server/http";
import { requireOwner } from "@/server/session";
import { afterConnecting } from "@/server/setup";

const NAMES = ["google", "stripe", "zoom", "paypal", "mail", "whatsapp"];

/** Connect buttons: off to the brand's own sign-in page, or a practice page in the demo. */
export const GET = route(async (_request, { slug, name }) => {
  if (!NAMES.includes(name)) throw new HttpError(404, "Not found");
  const { coach } = await requireOwner(slug);
  if (DEMO && !coach.integrations.ready()[name]) redirect(`/${slug}/practice/${name}`);
  const to = await coach.integrations.signIn(name).catch((error) => {
    if (!isExpected(error)) console.error(messageOf(error));
    const message = isExpected(error) ? error.message : "That didn’t open. Please try again.";
    return afterConnecting(coach, name, message);
  });
  redirect(to);
});
