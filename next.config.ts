import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
};

export default nextConfig;

// Disponibiliza os bindings (D1, R2, KV) no `next dev` via getCloudflareContext.
initOpenNextCloudflareForDev();
