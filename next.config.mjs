const nextConfig = {
  poweredByHeader: false,
  agentRules: false,
  /* whatever Vercel builds is a preview, see src/lib/showcase.js */
  env: { FALCOON_SHOWCASE: process.env.VERCEL ? "1" : "" },
  /* coaches' pages are kept for a minute and refreshed by the next visit, but never older than an hour */
  expireTime: 3600,
  experimental: {
    agentUpgrade: false,
    /* kept in memory, not on disk, so made-up addresses can't fill the disk */
    isrFlushToDisk: false,
    /* each part of the site has its own root layout, so the 404 page needs its own too */
    globalNotFound: true,
  },
  async redirects() {
    return [
      /* a coach who is signed in goes past the website, and /login opens their dashboard */
      ...["falcoon", "__Host-falcoon"].map((key) => ({
        source: "/",
        has: [{ type: "cookie", key }],
        destination: "/login",
        permanent: false,
      })),
      /* review links sent before reviews had a page of their own */
      {
        source: "/:slug/page",
        has: [{ type: "query", key: "review", value: "(?<key>.+)" }],
        destination: "/:slug/review/:key",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
