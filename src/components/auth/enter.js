import { api } from "@/api";
import { goTo } from "@/lib/browser";

/** Asks to come in, then opens whatever address the server answers with. */
export async function enter(way, details) {
  const answer = await api.auth[way](details);
  if (answer.go) await goTo(answer.go);
  return answer;
}
