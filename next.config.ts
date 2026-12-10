import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // WordPress hosts these assets; bypass Vercel's optimizer so image
    // delivery does not fail when the project's optimization quota is reached.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "admin.perkinssteel.com",
      },
    ],
  },
};

export default nextConfig;
