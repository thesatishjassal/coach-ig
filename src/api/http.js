/**
 * The one place that talks to a server. Components don't use it directly: they call a named function
 * from index.js, so every address the app uses is in one list.
 *
 * To use a server of your own, set NEXT_PUBLIC_API_URL in .env, such as https://api.example.com.
 */
import { syncClock } from "@/lib/server-clock";

const SERVER = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
const LONGEST_WAIT = 20_000;
/** A busy or restarting server. 0 means it couldn't be reached at all. */
const WORTH_ANOTHER_TRY = new Set([0, 429, 502, 503, 504]);

/** What went wrong, in words to show a person. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** The last answer from each address. The server doesn't send it again while nothing has changed. */
const lastAnswers = new Map();
/** Questions on their way, so two components asking the same thing share one answer. */
const onTheWay = new Map();

async function send(method, path, body) {
  const last = method === "GET" ? lastAnswers.get(path) : undefined;
  const headers = { Accept: "application/json" };
  if (last) headers["If-None-Match"] = last.version;
  /* a file upload sets its own type */
  const isFile = body instanceof FormData;
  if (body !== undefined && !isFile) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(SERVER + path, {
      method,
      headers,
      body: isFile || body === undefined ? body : JSON.stringify(body),
      cache: "no-store",
      credentials: SERVER ? "include" : "same-origin",
      signal: AbortSignal.timeout(LONGEST_WAIT),
    });
  } catch (reason) {
    if (reason?.name === "TimeoutError")
      throw new ApiError("The server is taking too long. Please try again.", 408);
    throw new ApiError("Can’t reach the server. Check your internet and try again.", 0);
  }
  syncClock(Date.parse(response.headers.get("date")));
  if (response.status === 304 && last) return last.answer;

  const answer = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(answer?.error || "Something went wrong. Please try again.", response.status);
  const version = method === "GET" && response.headers.get("etag");
  if (version) lastAnswers.set(path, { version, answer });
  return answer;
}

/** Reading twice does no harm, so it's tried three times. */
async function read(path) {
  for (let tries = 1; ; tries++) {
    try {
      return await send("GET", path);
    } catch (error) {
      if (tries === 3 || !WORTH_ANOTHER_TRY.has(error.status)) throw error;
      /* a different wait for everyone, so a crowd doesn't come back all at once */
      const wait = 400 * tries * (1 + Math.random());
      await new Promise((done) => setTimeout(done, wait));
    }
  }
}

/**
 * Saving is only ever tried once: twice could book or pay twice. Afterwards every question is asked
 * afresh, as an answer already on its way may be too old.
 */
async function save(method, path, body) {
  try {
    return await send(method, path, body);
  } finally {
    onTheWay.clear();
  }
}

export const http = {
  get(path) {
    if (!onTheWay.has(path))
      onTheWay.set(
        path,
        read(path).finally(() => onTheWay.delete(path)),
      );
    return onTheWay.get(path);
  },
  post: (path, body = {}) => save("POST", path, body),
  put: (path, body = {}) => save("PUT", path, body),
  patch: (path, body = {}) => save("PATCH", path, body),
  delete: (path) => save("DELETE", path),
};
