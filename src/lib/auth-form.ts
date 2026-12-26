export type AuthMode = "login" | "register" | "forgot" | "reset" | "admin";

export function parseAuthHash(
  mode: "login" | "reset",
  hash: string,
): { token: string; error: string } {
  const value = hash.startsWith("#") ? hash.slice(1) : hash;
  if (mode === "reset") {
    return value
      ? { token: value, error: "" }
      : {
          token: "",
          error: "This password-reset link is incomplete. Request a new one.",
        };
  }

  if (!value) return { token: "", error: "" };
  try {
    return { token: "", error: decodeURIComponent(value) };
  } catch {
    return {
      token: "",
      error: "That sign-in link could not be read. Please try again.",
    };
  }
}
