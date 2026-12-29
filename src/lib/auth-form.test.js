import { describe, expect, it } from "vitest";
import { parseAuthHash } from "./auth-form";

describe("authentication URL fragments", () => {
  it("reads password reset tokens without exposing them as messages", () => {
    expect(parseAuthHash("reset", "#one-time-token")).toEqual({
      token: "one-time-token",
      error: "",
    });
  });

  it("decodes sign-in errors returned by OAuth", () => {
    expect(parseAuthHash("login", "#Google%20sign-in%20failed")).toEqual({
      token: "",
      error: "Google sign-in failed",
    });
  });

  it("handles incomplete and malformed fragments", () => {
    expect(parseAuthHash("reset", "")).toMatchObject({ token: "", error: expect.any(String) });
    expect(parseAuthHash("login", "#%E0%A4%A").error).toContain("could not be read");
  });
});
