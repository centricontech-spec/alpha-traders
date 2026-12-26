import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
    // Room for a testimonial picture uploaded in the admin panel
    serverActions: { bodySizeLimit: "5mb" },
    // Hostinger's build sandbox blocks local connections, so run the CSS loader in threads, not in separate
    // processes. Next ignores this on Node 24.13.1 and newer, which is why package.json asks for Node 22.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
