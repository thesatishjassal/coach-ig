import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { goTo } from "@/lib/browser";
import { fakeServer, refuse } from "@/test/fake-server";
import { AuthForm } from "./AuthForm";

vi.mock("@/lib/browser", () => ({ goTo: vi.fn() }));
beforeEach(() => {
  goTo.mockClear();
  window.location.hash = "";
});

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));

it("logs in, then opens the address the server gives", async () => {
  const server = fakeServer({ "POST /auth/login": () => ({ go: "/ana" }) });
  render(<AuthForm mode="login" />);
  type("Email", "ana@example.com");
  type("Password", "a good password");
  press("Log in");
  await waitFor(() => expect(goTo).toHaveBeenCalledWith("/ana"));
  expect(server.sent("POST /auth/login")).toEqual([
    { email: "ana@example.com", password: "a good password" },
  ]);
});

it("shows why it was refused, and can be tried again", async () => {
  fakeServer({ "POST /auth/login": () => refuse(400, "That email or password isn’t right") });
  render(<AuthForm mode="login" />);
  type("Email", "ana@example.com");
  type("Password", "wrong");
  press("Log in");
  expect(screen.getByRole("button", { name: "Please wait…" }).disabled).toBe(true);
  expect((await screen.findByRole("alert")).textContent).toBe("That email or password isn’t right");
  expect(screen.getByRole("button", { name: "Log in" }).disabled).toBe(false);
  expect(goTo).not.toHaveBeenCalled();
});

it("asks for a name, an email and a password to sign up", () => {
  render(<AuthForm mode="register" google sample />);
  for (const label of ["Your name", "Email", "Password (8 characters or more)"])
    expect(screen.getByLabelText(label).required).toBe(true);
  expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Try the sample account" })).toBeTruthy();
});

it("shows and hides the password", () => {
  render(<AuthForm mode="login" />);
  expect(screen.getByLabelText("Password").type).toBe("password");
  press("Show password");
  expect(screen.getByLabelText("Password").type).toBe("text");
  press("Hide password");
  expect(screen.getByLabelText("Password").type).toBe("password");
});

it("says the same after asking for a link, whether or not there's an account", async () => {
  fakeServer({ "POST /auth/forgot": () => ({ sent: true }) });
  render(<AuthForm mode="forgot" />);
  type("Email", "someone@example.com");
  press("Send link");
  expect((await screen.findByRole("status")).textContent).toMatch(/^If that email has an account/);
});

it("saves a new password with the secret from the emailed link", async () => {
  const server = fakeServer({ "POST /auth/reset": () => ({ go: "/ana" }) });
  window.location.hash = "#the-secret";
  render(<AuthForm mode="reset" />);
  type("Password (8 characters or more)", "a new password");
  press("Save password");
  await waitFor(() => expect(goTo).toHaveBeenCalledWith("/ana"));
  expect(server.sent("POST /auth/reset")).toEqual([
    { password: "a new password", token: "the-secret" },
  ]);
  expect(window.location.hash).toBe("");
});

it("can't save a new password without the link", () => {
  render(<AuthForm mode="reset" />);
  expect(screen.getByRole("alert").textContent).toMatch(/link is incomplete/);
  expect(screen.getByRole("button", { name: "Save password" }).disabled).toBe(true);
});
