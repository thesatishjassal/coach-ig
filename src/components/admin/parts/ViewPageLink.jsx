"use client";

/** Opens the coach's page. Falcoon can see it before it's open to clients. */
export function ViewPageLink({ coach }) {
  if (!coach.slug) return null;
  return (
    <a className="btn" href={`/${coach.slug}/page`} target="_blank" rel="noopener noreferrer">
      View page
    </a>
  );
}
