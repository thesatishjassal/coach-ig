/** Finds a session by its address, its id, or an address it had before it was renamed. */
export const findService = (services, key) =>
  services.find((service) => service.slug === key || service.id === key) ??
  services.find((service) => service.old.includes(key));

/** Name and photo in the page itself, so the link looks right in WhatsApp, Instagram and Facebook. */
export function publicPageMetadata(slug, view, session) {
  if (view.closed) return { title: "Opening soon", robots: { index: false } };
  const service = session ? findService(view.services, session) : undefined;
  const { page } = view;
  const title = service ? `${service.name} with ${view.name}` : `${view.name}, ${page.role}`;
  const description = service?.summary || page.about || "Book a session online.";
  const url = `/${slug}/page${service ? `/${service.slug}` : ""}`;
  const image = service?.image || page.photo;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, ...(image ? { images: [image] } : {}) },
  };
}
