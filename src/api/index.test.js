import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { api } from ".";
import { http } from "./http";

vi.mock("./http", () => {
  const record = (method) => vi.fn((address) => ({ method, address }));
  return {
    http: Object.fromEntries(
      ["get", "post", "put", "patch", "delete"].map((name) => [name, record(name.toUpperCase())]),
    ),
  };
});

/** The file that answers an address: a folder with that name, or one in [brackets] that takes any. */
function routeFor(address) {
  let folder = path.resolve("src/app");
  for (const part of address.split("?")[0].split("/").filter(Boolean)) {
    const inside = fs.readdirSync(folder);
    const next = inside.includes(part) ? part : inside.find((name) => name.startsWith("["));
    if (!next) return "";
    folder = path.join(folder, next);
  }
  const file = path.join(folder, "route.js");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

/** Areas of api that a server of your own answers, such as "services". They have no file in this app. */
const ELSEWHERE = [];
const areas = Object.entries(api).filter(([area]) => !ELSEWHERE.includes(area));

describe.each(areas)("api.%s", (area, calls) => {
  it.each(Object.keys(calls))("%s has an address that answers", (name) => {
    const { method, address } = calls[name]("a-coach", "detail", {});
    const route = routeFor(address);
    expect(route, `${method} ${address}`).toMatch(new RegExp(`export const ${method}\\b`));
    /* every way to log in shares one file */
    if (area === "auth") expect(route).toContain(`async ${address.split("/")[2]}(`);
  });
});

it("sends what the server expects", () => {
  api.dashboard.act("ana", "saveProfile", { name: "Ana" });
  expect(http.post).toHaveBeenLastCalledWith("/ana/api/action", {
    action: "saveProfile",
    payload: { name: "Ana" },
  });
  api.dashboard.refund("ana", "b1");
  expect(http.post).toHaveBeenLastCalledWith("/ana/api/refund", { id: "b1" });
  api.account.connect("ana", "make", { url: "https://example.com" });
  expect(http.post).toHaveBeenLastCalledWith("/ana/api/connect", {
    name: "make",
    fields: { url: "https://example.com" },
  });
});
