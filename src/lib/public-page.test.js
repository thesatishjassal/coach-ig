import { describe, expect, it } from "vitest";
import { sampleCoach } from "@/server/seed/coach";
import { publicView } from "./domain/booking";
import { findService, publicPageMetadata } from "./public-page";

const now = Date.parse("2027-01-05T09:00:00Z");
const view = publicView(sampleCoach(now), now);

describe("public page metadata", () => {
  it("describes one session on its own address", () => {
    const metadata = publicPageMetadata("hannah-whitlock", view, "first-consultation");
    expect(metadata.title).toBe(`First consultation with ${view.name}`);
    expect(metadata.alternates?.canonical).toBe("/hannah-whitlock/page/first-consultation");
    expect(metadata.openGraph?.images).toEqual([view.services[0].image]);
  });

  it("falls back to the coach for a session that doesn't exist", () => {
    const metadata = publicPageMetadata("hannah-whitlock", view, "nothing");
    expect(metadata.title).toBe(`${view.name}, ${view.page.role}`);
    expect(metadata.alternates?.canonical).toBe("/hannah-whitlock/page");
  });

  it("gives nothing away while the page is closed", () => {
    const metadata = publicPageMetadata("hannah-whitlock", {
      closed: true,
      name: view.name,
      page: { brand: "#241f1c" },
    });
    expect(metadata).toEqual({ title: "Opening soon", robots: { index: false } });
  });
});

describe("finding a session", () => {
  const [first, second] = view.services;
  it("keeps old links working after a rename, but never over a current name", () => {
    const list = [
      { ...first, old: ["intro"] },
      { ...second, old: [first.slug] },
    ];
    expect(findService(list, "intro")?.id).toBe(first.id);
    expect(findService(list, first.slug)?.id).toBe(first.id);
    expect(findService(list, "gone")).toBeUndefined();
  });
});
