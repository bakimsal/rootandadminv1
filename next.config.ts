import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next dev/build AGENTS.md'ye kendi bloklarını eklemesin; AGENTS.md proje belgesidir (spec 0003, AC-10).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
