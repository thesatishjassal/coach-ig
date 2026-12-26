export interface BackendRewrite {
  source: string;
  destination: string;
}

export function backendRewrites(apiOrigin: string): BackendRewrite[] {
  const parsedOrigin = new URL(apiOrigin);
  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.pathname !== "/" ||
    parsedOrigin.search ||
    parsedOrigin.hash ||
    parsedOrigin.username ||
    parsedOrigin.password
  ) {
    throw new Error(
      "FALCOON_API_URL must be an HTTP(S) origin without credentials, a path, or query string.",
    );
  }

  const origin = parsedOrigin.origin;
  return [
    { source: "/auth/:path*", destination: `${origin}/auth/:path*` },
    { source: "/api/:path*", destination: `${origin}/api/:path*` },
    { source: "/:slug/api/:path*", destination: `${origin}/:slug/api/:path*` },
    { source: "/connect/:provider", destination: `${origin}/connect/:provider` },
    { source: "/connect/:provider/back", destination: `${origin}/connect/:provider/back` },
    { source: "/:slug/connect/:provider", destination: `${origin}/:slug/connect/:provider` },
    { source: "/:slug/connect/:provider/back", destination: `${origin}/:slug/connect/:provider/back` },
    { source: "/page/photo", destination: `${origin}/page/photo` },
    { source: "/:slug/page/photo", destination: `${origin}/:slug/page/photo` },
    { source: "/invoice/:key", destination: `${origin}/invoice/:key` },
    { source: "/:slug/invoice/:key", destination: `${origin}/:slug/invoice/:key` },
    { source: "/admin/photo", destination: `${origin}/admin/photo` },
  ];
}
