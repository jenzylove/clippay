import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingRoot: path.join(currentDir, "../.."),
  transpilePackages: ["@clippay/api", "@clippay/core"],
  serverExternalPackages: [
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
