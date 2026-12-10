import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Don't regenerate the managed AGENTS.md blocks on `next dev`.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
