/**
 * Starts the finished app in an empty folder of its own and uses it the way people do.
 * Needs a build first: npm run build, then npm run test:app.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STEPS } from "@/lib/domain/admin";

const PASSWORD = "a-founder-password-for-tests";
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "falcoon-app-"));
let server, site;

async function freePort() {
  const probe = net.createServer().listen(0);
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise((done) => probe.close(done));
  return port;
}

beforeAll(async () => {
  if (!fs.existsSync(".next/BUILD_ID")) throw new Error("Run npm run build first");
  const port = await freePort();
  site = `http://localhost:${port}`;
  /* none of your own settings: no real emails, payments or records */
  const names = fs.readFileSync(".env.example", "utf8").matchAll(/^#? ?([A-Z_]+)=/gm);
  const env = { ...process.env, ...Object.fromEntries([...names].map(([, name]) => [name, ""])) };
  Object.assign(env, { SITE_URL: site, DATA_DIR: folder, ADMIN_PASSWORD: PASSWORD });

  let said = "";
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], {
    env,
  });
  for (const stream of [server.stdout, server.stderr]) stream.on("data", (text) => (said += text));
  for (;;) {
    if (server.exitCode !== null) throw new Error(`The app stopped: ${said}`);
    if (await fetch(`${site}/icon.svg`).catch(() => null)) return;
    await new Promise((done) => setTimeout(done, 200));
  }
}, 60_000);

afterAll(async () => {
  if (server?.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

/** Someone with a browser of their own, so they stay logged in. */
function person() {
  const cookies = new Map();
  return async function ask(address, payload, headers = {}) {
    const response = await fetch(site + address, {
      method: payload ? "POST" : "GET",
      redirect: "manual",
      headers: {
        cookie: [...cookies].map((pair) => pair.join("=")).join("; "),
        ...(payload && { "Content-Type": "application/json" }),
        ...headers,
      },
      body: payload && JSON.stringify(payload),
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(line);
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      goesTo: response.headers.get("location")?.replace(site, ""),
      text,
      json: () => JSON.parse(text),
    };
  };
}

describe("the website", () => {
  it.each([
    ["/", "Get booked without a website."],
    ["/pricing", "£99"],
    ["/help", "Help"],
    ["/terms", "Terms"],
    ["/privacy", "Privacy"],
    ["/login", "Log in"],
    ["/register", "Create your account"],
    ["/forgot", "Forgot password?"],
    ["/admin/login", "Founder log in"],
  ])("%s opens", async (address, words) => {
    const page = await person()(address);
    expect(page.status).toBe(200);
    expect(page.text).toContain(words);
  });

  it.each(["/nobody-here/page", "/no/such/page", "/nobody-here/api/page"])(
    "%s isn't there, and says so",
    async (address) => expect((await person()(address)).status).toBe(404),
  );
});

describe("a coach, a founder and a client", () => {
  const coach = person();
  const founder = person();
  const visitor = person();
  let slug, booked;

  it("signs up and finishes setup", async () => {
    const { go } = (
      await coach("/auth/register", {
        name: "Ana Reyes",
        email: "ana@example.com",
        password: "a good password",
      })
    ).json();
    expect(go).toBe("/ana-reyes/setup");
    slug = go.split("/")[1];
    expect((await coach("/")).goesTo).toBe("/login");
    expect((await coach("/login")).goesTo).toBe(go);

    const work = (role) => coach(`/${slug}/api/me`, { do: "work", type: "yoga", role });
    expect((await work("Astronaut")).status).toBe(400);
    expect((await work("Pilates teacher")).json().page.role).toBe("Pilates teacher");
    const account = (await coach(`/${slug}/api/me`, { do: "finish" })).json();
    expect(account).toMatchObject({ slug, status: "new", page: { published: true } });
    expect((await coach("/login")).goesTo).toBe(`/${slug}`);
  });

  it("isn't open to clients until the founder puts it live", async () => {
    expect((await visitor(`/${slug}/api/page`)).json().closed).toBe(true);
    expect((await visitor("/admin/api/state")).status).toBe(401);
    expect((await coach("/admin/api/action", { action: "approve", payload: {} })).status).toBe(401);
    expect((await visitor("/auth/admin", { password: "a guess" })).status).toBe(400);

    await founder("/auth/admin", { password: PASSWORD });
    const { coaches } = (await founder("/admin/api/state")).json();
    const { id } = coaches.find(({ email }) => email === "ana@example.com");
    const decide = (action, details) =>
      founder("/admin/api/action", { action, payload: { id, ...details } });
    await decide("approve");
    expect((await decide("golive")).json().error).toMatch(/^Still to do/);
    for (const [k] of STEPS) await decide("step", { k, on: true });
    expect((await decide("golive")).status).toBe(200);
    expect((await visitor(`/${slug}/api/page`)).json().closed).toBeUndefined();
  });

  it("has one public page, kept for everyone", async () => {
    const page = await visitor(`/${slug}/page`);
    expect(page.status).toBe(200);
    expect(page.text).toContain("Ana Reyes");
    expect(page.headers.get("cache-control")).toMatch(/s-maxage=60/);
    expect(page.headers.get("set-cookie")).toBeNull();
    /* the coach is sent the very same copy, so nothing private can be in it */
    expect((await coach(`/${slug}/page`)).text).toBe(page.text);
    expect(page.text).not.toContain("ana@example.com");
  });

  it("gets booked, once", async () => {
    const { services, slots } = (await visitor(`/${slug}/api/page`)).json();
    const [{ id: serviceId, minutes }] = services;
    const day = Object.keys(slots[minutes]).sort()[0];
    const [time] = slots[minutes][day];
    const client = { name: "Sam Hill", email: "sam@example.com" };
    const order = { serviceId, day, time, token: "sams-own-token", client };

    expect((await visitor(`/${slug}/api/hold`, order)).json().until).toBeGreaterThan(Date.now());
    const other = { ...order, token: "someone-elses-token" };
    expect((await person()(`/${slug}/api/book`, other)).json().error).toMatch(/just gone/);
    booked = await visitor(`/${slug}/api/book`, order);
    expect(booked.status).toBe(200);
    expect((await visitor(`/${slug}/api/book`, order)).json().error).toMatch(/just gone/);

    const { slots: left } = (await visitor(`/${slug}/api/page`)).json();
    expect(left[minutes][day] ?? []).not.toContain(time);
  });

  it("shows the coach their booking, and nothing to anyone else", async () => {
    const state = await coach(`/${slug}/api/state`);
    expect(state.json().clients).toMatchObject([{ name: "Sam Hill", email: "sam@example.com" }]);
    expect((await visitor(`/${slug}/api/state`)).status).toBe(401);
    expect((await visitor(`/${slug}/calendar`)).goesTo).toBe("/login");
    expect((await visitor(`/${slug}`)).goesTo).toBe(`/${slug}/page`);
    expect((await visitor(`/${slug}/api/page`)).text).not.toContain("Sam Hill");
    const action = { action: "saveProfile", payload: { name: "Not Ana" } };
    expect((await visitor(`/${slug}/api/action`, action)).status).toBe(401);
  });

  it("answers a dashboard's refresh with nothing when nothing changed", async () => {
    const first = await coach(`/${slug}/api/state`);
    const seen = { "If-None-Match": first.headers.get("etag") };
    const again = await coach(`/${slug}/api/state`, undefined, seen);
    expect([again.status, again.text]).toEqual([304, ""]);
    await coach(`/${slug}/api/action`, { action: "read", payload: { all: true } });
    expect((await coach(`/${slug}/api/state`, undefined, seen)).status).toBe(200);
  });

  it("changes the password, and keeps receipts private", async () => {
    const elsewhere = person();
    await elsewhere("/auth/login", { email: "ana@example.com", password: "a good password" });
    const change = (current) => coach("/auth/password", { current, password: "a better password" });
    expect((await change("a guess")).json().error).toMatch(/isn’t right/);
    expect((await change("a good password")).status).toBe(200);
    expect((await coach(`/${slug}/api/state`)).status).toBe(200);
    expect((await elsewhere(`/${slug}/api/state`)).status).toBe(401);

    const receipt = await coach(`/${slug}/receipt/example`);
    expect(receipt.text).toContain("Example only");
    expect((await coach(`/${slug}/receipt/FAL-9999`)).status).toBe(404);
    expect((await visitor(`/${slug}/receipt/example`)).goesTo).toBe("/login");
  });

  it("lets nobody in after logging out", async () => {
    await coach("/auth/logout", {});
    expect((await coach(`/${slug}/api/state`)).status).toBe(401);
  });
});
