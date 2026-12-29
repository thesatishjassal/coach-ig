/** Small jobs only a browser can do. */
import { api } from "@/api";

/**
 * Opens another part of the app. Each part has its own layout and styles, so it's a full page load,
 * and nothing of the last person stays in memory. Only ever to an address on this site.
 *
 * The promise never settles, so a button waiting for it stays busy until the new page is there.
 */
export function goTo(path) {
  if (!path?.startsWith("/") || path.startsWith("//"))
    throw new Error("Something went wrong. Please try again.");
  window.location.assign(path);
  return new Promise(() => {});
}

export const logOut = async () => goTo((await api.auth.logout()).go);
export const logOutAdmin = async () => goTo((await api.auth.adminLogout()).go);

/** Copies text, or shows it when the browser won't allow that. */
export async function copyText(text, tell) {
  try {
    await navigator.clipboard.writeText(text);
    tell("Link copied");
  } catch {
    tell(text);
  }
}
