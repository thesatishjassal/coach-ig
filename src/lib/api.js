/** Calls one of this site's own API routes and turns a refusal into an Error with a readable message. */
export async function callApi(url, payload) {
  let response;
  try {
    response = await fetch(
      url,
      payload === undefined
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
    );
  } catch {
    throw new Error("Can’t reach the server. Check your internet and try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || "Something went wrong. Please try again.");
  return body;
}

export async function logOut() {
  await callApi("/auth/logout", {});
  // a full page load: signing in has its own layout, and nothing of the last person stays in memory
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}

/** Copies text, or shows it when the browser won't allow that. */
export async function copyText(text, tell) {
  try {
    await navigator.clipboard.writeText(text);
    tell("Link copied");
  } catch {
    tell(text);
  }
}
