import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { apply, publicView } from "@/lib/domain/booking";
import { sampleCoach } from "@/server/seed/coach";
import { fakeServer, refuse } from "@/test/fake-server";
import { PublicPage } from "./PublicPage";

vi.mock("next/navigation", () => ({ usePathname: () => "/ana/page", useRouter: () => ({}) }));

let coaches = 0;
/** A coach whose page is open, and a server that keeps their diary like the real one. */
function openCoach({ mine = false, notice = null } = {}) {
  /* a new address each time, as one visit is counted per page */
  const slug = `coach-${++coaches}`;
  let state = sampleCoach(Date.now(), true);
  state.page.published = true;
  state.account.name = "Ana Reyes";
  const change = (action) => (details) => {
    try {
      const out = apply(state, action, details, Date.now());
      state = out.state;
      return out.result ?? {};
    } catch (error) {
      return refuse(400, error.message);
    }
  };
  const view = () => ({ ...publicView(state, Date.now()), mine, notice });
  const server = fakeServer({
    [`POST /${slug}/api/stat`]: () => ({ mine }),
    [`GET /${slug}/api/page`]: view,
    [`POST /${slug}/api/hold`]: change("event.hold"),
    [`POST /${slug}/api/book`]: change("event.book"),
  });
  return { slug, view: view(), server, change, bookings: () => state.bookings };
}

const dialog = () => within(screen.getByRole("dialog"));
const times = () => dialog().getAllByRole("button", { name: /^\d\d:\d\d/ });
/** UK time. Visitors elsewhere see their own time after it. */
const timeOn = (button) => button.textContent.slice(0, 5);
const type = (label, value) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });

describe("booking", () => {
  it("holds the time that's tapped, then books it", async () => {
    const { slug, view, server, bookings } = openCoach();
    render(<PublicPage slug={slug} view={view} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Book a session" })[0]);
    fireEvent.click(times()[0]);
    await waitFor(() => expect(dialog().getByText("Your details")).toBeTruthy());
    const [held] = server.sent(`POST /${slug}/api/hold`);

    type("Full name", "Sam Hill");
    type("Email", "sam@example.com");
    fireEvent.click(dialog().getByRole("button", { name: /^Book/ }));
    await waitFor(() => expect(dialog().getByText(/You’re booked in, Sam/)).toBeTruthy());
    expect(bookings()).toHaveLength(1);
    expect(server.sent(`POST /${slug}/api/book`)[0]).toMatchObject({
      ...held,
      client: { name: "Sam Hill", email: "sam@example.com" },
    });
  });

  it("goes back to fresh times when someone else was quicker", async () => {
    const { slug, view, change, bookings } = openCoach();
    render(<PublicPage slug={slug} view={view} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Book a session" })[0]);
    const time = timeOn(times()[0]);
    const service = view.services[0];
    const day = Object.keys(view.slots[service.minutes]).sort()[0];
    const client = { name: "Lee Park", email: "lee@example.com" };
    change("event.book")({ serviceId: service.id, day, time, token: "someone-else-1", client });
    expect(bookings()).toHaveLength(1);

    fireEvent.click(times()[0]);
    expect((await dialog().findByRole("alert")).textContent).toMatch(/just gone/);
    await waitFor(() => expect(times().map(timeOn)).not.toContain(time));
  });
});

describe("a page that isn't open yet", () => {
  const closed = { closed: true, name: "Ana Reyes", services: [], page: { brand: "#012169" } };

  it("says so to visitors", async () => {
    const { slug, server } = openCoach();
    render(<PublicPage slug={slug} view={{ ...closed, now: Date.now() }} />);
    expect(screen.getByRole("heading", { name: "Opening soon" })).toBeTruthy();
    await waitFor(() => expect(server.calls).toHaveLength(1));
    expect(screen.queryByRole("button", { name: "Book a session" })).toBeNull();
  });

  it("still shows the coach their own page, and why it's closed", async () => {
    const notice = { title: "Falcoon is checking your page.", text: "Not long now." };
    const { slug } = openCoach({ mine: true, notice });
    render(<PublicPage slug={slug} view={{ ...closed, now: Date.now() }} />);
    expect(await screen.findByText("Falcoon is checking your page.")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Book a session" }).length).toBeGreaterThan(0);
  });
});

it("asks for anything newer only when the page is an older copy", async () => {
  const asked = (server) => server.calls.filter(({ name }) => name.startsWith("GET"));
  const now = openCoach();
  render(<PublicPage slug={now.slug} view={now.view} />);
  await waitFor(() => expect(now.server.calls).toHaveLength(1));
  expect(asked(now.server)).toHaveLength(0);

  const old = openCoach();
  render(<PublicPage slug={old.slug} view={{ ...old.view, now: Date.now() - 5 * 60_000 }} />);
  await waitFor(() => expect(asked(old.server)).toHaveLength(1));
});
