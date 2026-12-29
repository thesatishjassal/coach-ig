import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const answer = (body, { status = 200, ...headers } = {}) =>
  new Response(status === 304 ? null : JSON.stringify(body), { status, headers });

let http;
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn());
  ({ http } = await import("./http"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Lets the waits between tries pass at once. */
const settle = async (promise) => {
  const outcome = promise.then(
    (value) => ({ value }),
    (error) => ({ error }),
  );
  await vi.runAllTimersAsync();
  return outcome;
};

describe("asking", () => {
  it("asks once when two components want the same thing", async () => {
    fetch.mockResolvedValue(answer({ name: "Ana" }));
    const [one, two] = await Promise.all([http.get("/ana/api/state"), http.get("/ana/api/state")]);
    expect(one).toEqual({ name: "Ana" });
    expect(two).toBe(one);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("isn't sent the same answer twice", async () => {
    fetch.mockResolvedValueOnce(answer({ name: "Ana" }, { etag: '"1"' }));
    const first = await http.get("/ana/api/state");
    fetch.mockResolvedValueOnce(answer(null, { status: 304 }));
    expect(await http.get("/ana/api/state")).toBe(first);
    expect(fetch.mock.calls[1][1].headers["If-None-Match"]).toBe('"1"');
  });

  it("tries again when the server is busy, then gives up", async () => {
    fetch
      .mockResolvedValueOnce(answer({}, { status: 503 }))
      .mockResolvedValueOnce(answer({ ok: 1 }));
    expect((await settle(http.get("/busy"))).value).toEqual({ ok: 1 });
    fetch.mockClear().mockImplementation(async () => answer({}, { status: 503 }));
    expect((await settle(http.get("/busy"))).error.status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("doesn't ask again after a clear no", async () => {
    fetch.mockResolvedValue(answer({ error: "Please log in again" }, { status: 401 }));
    const { error } = await settle(http.get("/ana/api/state"));
    expect(error).toMatchObject({ status: 401, message: "Please log in again" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("saving", () => {
  it("sends JSON, and only ever once", async () => {
    fetch.mockResolvedValue(answer({}, { status: 503 }));
    const { error } = await settle(http.post("/ana/api/book", { time: "09:00" }));
    expect(error.message).toBe("Something went wrong. Please try again.");
    expect(fetch).toHaveBeenCalledTimes(1);
    const [address, request] = fetch.mock.calls[0];
    expect(address).toBe("/ana/api/book");
    expect(request).toMatchObject({ method: "POST", body: '{"time":"09:00"}' });
    expect(request.headers["Content-Type"]).toBe("application/json");
  });

  it("makes the next question a fresh one", async () => {
    let arrive;
    fetch.mockReturnValueOnce(new Promise((done) => (arrive = done)));
    const old = http.get("/ana/api/state");
    fetch.mockResolvedValueOnce(answer({}));
    await http.post("/ana/api/action", {});
    fetch.mockResolvedValueOnce(answer({ name: "New" }));
    expect(await http.get("/ana/api/state")).toEqual({ name: "New" });
    arrive(answer({ name: "Old" }));
    expect(await old).toEqual({ name: "Old" });
  });

  it("sends a file as it is, so the browser can label it", async () => {
    fetch.mockResolvedValue(answer({}));
    const form = new FormData();
    form.set("photo", new Blob(["x"]), "me.jpg");
    await http.post("/ana/api/photo", form);
    const [, request] = fetch.mock.calls[0];
    expect(request.body).toBe(form);
    expect(request.headers["Content-Type"]).toBeUndefined();
  });
});

it("says so when the server can't be reached", async () => {
  fetch.mockRejectedValue(new TypeError("Failed to fetch"));
  const { error } = await settle(http.post("/ana/api/book"));
  expect(error).toMatchObject({
    status: 0,
    message: "Can’t reach the server. Check your internet and try again.",
  });
});

it("can talk to a server of your own", async () => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/");
  vi.resetModules();
  ({ http } = await import("./http"));
  fetch.mockResolvedValue(answer({}));
  await http.get("/ana/api/state");
  const [address, request] = fetch.mock.calls[0];
  expect(address).toBe("https://api.example.com/ana/api/state");
  expect(request.credentials).toBe("include");
});
