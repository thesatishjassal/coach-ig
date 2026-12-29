import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PayForm } from "./PayForm";

const act = vi.fn(async () => ({}));
vi.mock("../../DashboardProvider", () => ({
  useDashboard: () => ({
    state: { account: { name: "Ana", business: "", email: "ana@example.com" } },
    act,
    closePanel: vi.fn(),
    tell: vi.fn(),
  }),
}));

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

it("sends only the last four digits of a card", async () => {
  render(<PayForm />);
  type("Card number", "4242424242424242");
  type("Expiry date", "1249");
  type("Security code", "123");
  fireEvent.click(screen.getByRole("button", { name: "Save card" }));
  await waitFor(() =>
    expect(act).toHaveBeenCalledWith("savePayMethod", {
      kind: "card",
      brand: "Visa",
      last4: "4242",
      expires: "12/49",
    }),
  );
});

it("switches to Direct Debit and PayPal", () => {
  render(<PayForm />);
  fireEvent.click(screen.getByRole("button", { name: "Direct Debit" }));
  expect(screen.getByLabelText("Sort code")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "PayPal" }));
  expect(screen.getByLabelText(/PayPal email/)).toBeTruthy();
});
