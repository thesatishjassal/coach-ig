import { api } from "@/api";

let token = "";
/** Marks this visitor's held time, so it still looks free to them. Made once per visit, in the browser only. */
export function visitorToken() {
  token ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  return token;
}

const visits = new Map();
/** Counts one visit each time the page is opened, not for each session looked at. */
export function countVisit(slug) {
  if (!visits.has(slug))
    visits.set(
      slug,
      api.page.visit(slug).catch(() => ({ mine: false })),
    );
  return visits.get(slug);
}
