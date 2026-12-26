import type { NextConfig } from "next";
import { backendRewrites } from "./src/lib/backend-rewrites";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  async rewrites() {
    return {
      beforeFiles: backendRewrites(
        process.env.FALCOON_API_URL || "http://127.0.0.1:4000",
      ),
    };
  },
};

export default nextConfig;
