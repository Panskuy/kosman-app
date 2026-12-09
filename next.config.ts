import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // mengaktifkan forbidden() / unauthorized() dari next/navigation
    authInterrupts: true,
  },
};

export default nextConfig;
