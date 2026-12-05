import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    "@clippay/api",
    "@clippay/core",
    "@altananetwork/sdk",
    "@selfxyz/agent-sdk",
    "@celo/attribution-tags",
    "@x402/core",
    "@x402/evm",
    "@x402/fetch",
    "@x402/hono",
    "ethers",
    "viem",
    "hono",
  ],
};

export default nextConfig;
