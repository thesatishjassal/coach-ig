/**
 * A coach's own picture. These are uploads or links to any site, already shrunk before they're saved,
 * so they are shown as they are instead of going through next/image.
 */
export function Picture({ alt, ...props }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} {...props} />;
}
