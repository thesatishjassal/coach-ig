import { describe, expect, it } from "vitest";
import {
  buildPublicPageMetadata,
  type PublicPageData,
} from "./public-page";

describe("public page metadata", () => {
  const page: PublicPageData = {
    name: "Hannah Whitlock",
    page: {
      about: "Nutrition support for busy people.",
      photo: "data:image/jpeg;base64,AA==",
      role: "Nutrition coach",
    },
    services: [
      {
        id: "s1",
        slug: "first-consultation",
        name: "First consultation",
        summary: "A practical first session.",
      },
    ],
  };

  it("creates canonical and social metadata for a coach session", () => {
    const metadata = buildPublicPageMetadata(
      page,
      "https://falcoon.example",
      "hannah-whitlock",
      "first-consultation",
    );

    expect(metadata.title).toBe("First consultation with Hannah Whitlock");
    expect(metadata.description).toBe("A practical first session.");
    expect(metadata.alternates?.canonical).toBe(
      "https://falcoon.example/hannah-whitlock/page/first-consultation",
    );
    expect(metadata.openGraph?.images).toEqual([
      "https://falcoon.example/hannah-whitlock/page/photo?s=s1",
    ]);
  });

  it("does not publish a closed coach's photo or draft description", () => {
    const metadata = buildPublicPageMetadata(
      {
        ...page,
        closed: true,
        page: { photo: "data:image/jpeg;base64,AA==" },
      },
      "https://falcoon.example",
    );

    expect(metadata.title).toBe("Opening soon");
    expect(metadata.description).toBe("");
    expect(metadata.openGraph?.images).toBeUndefined();
  });
});
