import { describe, expect, it } from "vitest";
import { backendRewrites } from "./backend-rewrites";

describe("backend rewrites", () => {
  const rewrites = backendRewrites("http://127.0.0.1:4000");

  it("forwards auth, shared APIs, and coach-scoped APIs to the backend", () => {
    expect(rewrites).toContainEqual({
      source: "/auth/:path*",
      destination: "http://127.0.0.1:4000/auth/:path*",
    });
    expect(rewrites).toContainEqual({
      source: "/api/:path*",
      destination: "http://127.0.0.1:4000/api/:path*",
    });
    expect(rewrites).toContainEqual({
      source: "/:slug/api/:path*",
      destination: "http://127.0.0.1:4000/:slug/api/:path*",
    });
  });

  it("keeps OAuth, photos, and invoice URLs on the backend", () => {
    expect(rewrites.map(({ source }) => source)).toEqual(
      expect.arrayContaining([
        "/connect/:provider",
        "/:slug/connect/:provider/back",
        "/page/photo",
        "/:slug/page/photo",
        "/invoice/:key",
        "/:slug/invoice/:key",
      ]),
    );
  });

  it("rejects backend URLs that cannot be used as an origin", () => {
    expect(() => backendRewrites("https://user:password@example.com")).toThrow(
      "FALCOON_API_URL must be an HTTP(S) origin",
    );
    expect(() => backendRewrites("http://localhost:4000/api")).toThrow(
      "FALCOON_API_URL must be an HTTP(S) origin",
    );
  });
});
