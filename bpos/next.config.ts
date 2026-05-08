import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

  // Silence Prisma's bundling warnings in the Next.js build output.
  serverExternalPackages: ["@prisma/adapter-pg", "pg"],
};

export default nextConfig;
