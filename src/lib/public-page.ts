import type { Metadata } from "next";

export interface PublicPageData {
  closed?: boolean;
  name: string;
  business?: string;
  page: {
    about?: string;
    brand?: string;
    photo?: string;
    role?: string;
  };
  services?: Array<{
    id: string;
    slug: string;
    old?: string[];
    image?: string;
    name: string;
    summary?: string;
  }>;
}

export async function getPublicPageData(slug?: string): Promise<PublicPageData> {
  const backendOrigin =
    process.env.FALCOON_API_URL || "http://127.0.0.1:4000";
  const pathname = slug
    ? `/${encodeURIComponent(slug)}/api/page`
    : "/api/page";
  const response = await fetch(new URL(pathname, backendOrigin), {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Public page data could not be loaded (${response.status}).`);
  }
  return response.json();
}

export function buildPublicPageMetadata(
  data: PublicPageData,
  siteUrl: string,
  slug?: string,
  session?: string,
): Metadata {
  const service = session
    ? data.services?.find(
        (item) =>
          item.id === session ||
          item.slug === session ||
          item.old?.includes(session),
      )
    : undefined;
  const pagePath = `${slug ? `/${encodeURIComponent(slug)}` : ""}/page`;
  const canonicalPath = service
    ? `${pagePath}/${encodeURIComponent(service.slug)}`
    : pagePath;
  const photo = data.closed ? "" : service?.image || data.page.photo || "";
  const image = photo
    ? photo.startsWith("data:")
      ? new URL(
          `${slug ? `/${encodeURIComponent(slug)}` : ""}/page/photo${service ? `?s=${encodeURIComponent(service.id)}` : ""}`,
          siteUrl,
        ).href
      : photo
    : undefined;
  const title = data.closed
    ? "Opening soon"
    : service
      ? `${service.name} with ${data.name}`
      : `${data.name}, ${data.page.role || ""}`.replace(/,\s*$/, "");
  const description = data.closed
    ? ""
    : service?.summary || data.page.about || "Book a session online.";
  const url = new URL(canonicalPath, siteUrl).href;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export async function getPublicPageMetadata(
  slug?: string,
  session?: string,
): Promise<Metadata> {
  const data = await getPublicPageData(slug);
  const siteUrl = process.env.SITE_URL || "http://localhost:3000";
  return buildPublicPageMetadata(data, siteUrl, slug, session);
}
