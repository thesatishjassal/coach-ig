import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { fakeServer, refuse } from "@/test/fake-server";
import { ReviewForm } from "./ReviewForm";

function leaveReview() {
  render(<ReviewForm slug="ana" coach="Ana Reyes" reviewKey="k3y" />);
  fireEvent.click(screen.getByLabelText("4 stars"));
  fireEvent.change(screen.getByLabelText("A few words"), { target: { value: "Calm and clear" } });
  fireEvent.change(screen.getByLabelText("Your first name"), { target: { value: "Sam" } });
  fireEvent.click(screen.getByRole("button", { name: "Send review" }));
}

it("sends the stars and words with the private link's key, then says thank you", async () => {
  const server = fakeServer({ "POST /ana/api/review": () => ({}) });
  leaveReview();
  expect(await screen.findByRole("heading", { name: "Thank you" })).toBeTruthy();
  expect(server.sent("POST /ana/api/review")).toEqual([
    { stars: "4", words: "Calm and clear", video: "", name: "Sam", key: "k3y" },
  ]);
});

it("keeps what they wrote when it's refused", async () => {
  fakeServer({ "POST /ana/api/review": () => refuse(400, "You’ve already left a review.") });
  leaveReview();
  expect((await screen.findByRole("alert")).textContent).toBe("You’ve already left a review.");
  expect(screen.getByLabelText("A few words").value).toBe("Calm and clear");
});
